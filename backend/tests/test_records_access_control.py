import os
import sys
import tempfile
import unittest
from pathlib import Path

from fastapi import HTTPException

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_db_connection, init_db  # noqa: E402
from app.dependencies import get_current_user  # noqa: E402
from app.routes import records as records_routes  # noqa: E402
from app.schemas import RecordCreate, RecordUpdate  # noqa: E402


class RecordsAccessControlTests(unittest.TestCase):
    def setUp(self) -> None:
        self._temp_dir = tempfile.TemporaryDirectory()
        self._previous_db_path = os.environ.get("BRANCHFLOW_DB_PATH")
        os.environ["BRANCHFLOW_DB_PATH"] = os.path.join(
            self._temp_dir.name, "test_branchflow.db"
        )
        init_db()
        self.alice = get_current_user("alice")
        self.bob = get_current_user("bob")

    def tearDown(self) -> None:
        if self._previous_db_path is None:
            os.environ.pop("BRANCHFLOW_DB_PATH", None)
        else:
            os.environ["BRANCHFLOW_DB_PATH"] = self._previous_db_path
        self._temp_dir.cleanup()

    def _get_record_owner_id(self, record_id: int) -> int | None:
        with get_db_connection() as connection:
            row = connection.execute(
                "SELECT owner_id FROM records WHERE id = ?",
                (record_id,),
            ).fetchone()
        return (
            int(row["owner_id"])
            if row is not None and row["owner_id"] is not None
            else None
        )

    def test_all_record_routes_require_get_current_user_dependency(self) -> None:
        record_routes = [
            route
            for route in records_routes.router.routes
            if hasattr(route, "dependant") and route.path.startswith("/api/records")
        ]
        self.assertEqual(len(record_routes), 6)

        for route in record_routes:
            dep_callables = [dep.call for dep in route.dependant.dependencies]
            self.assertIn(
                get_current_user,
                dep_callables,
                f"Route {route.methods} {route.path} is missing get_current_user dependency",
            )

    def test_alice_can_list_create_search_update_and_delete_own_records(self) -> None:
        # Create
        created = records_routes.create_record(
            RecordCreate(
                title="Alice Firewall Audit",
                description="Verify production firewall rules.",
                category="Infrastructure",
                status="Active",
            ),
            current_user=self.alice,
        )
        record_id = created["id"]
        self.assertEqual(created["title"], "Alice Firewall Audit")

        # List
        listed = records_routes.get_records(current_user=self.alice)
        self.assertEqual([item["id"] for item in listed], [record_id])

        # Get by ID
        fetched = records_routes.get_record(record_id, current_user=self.alice)
        self.assertEqual(fetched["id"], record_id)

        # Search
        search_results = records_routes.search_records(
            query="Firewall", current_user=self.alice
        )
        self.assertEqual([item["id"] for item in search_results], [record_id])

        # Update
        updated = records_routes.update_record(
            RecordUpdate(
                title="Alice Firewall Audit v2",
                description="Completed production firewall review.",
                category="Infrastructure",
                status="Completed",
            ),
            record_id=record_id,
            current_user=self.alice,
        )
        self.assertEqual(updated["title"], "Alice Firewall Audit v2")
        self.assertEqual(updated["status"], "Completed")

        # Delete
        deleted = records_routes.delete_record(record_id, current_user=self.alice)
        self.assertEqual(deleted.id, record_id)

        # Confirm removed
        with self.assertRaises(HTTPException) as ctx:
            records_routes.get_record(record_id, current_user=self.alice)
        self.assertEqual(ctx.exception.status_code, 404)

    def test_newly_created_record_is_assigned_to_creator_and_ignores_payload_owner_id(
        self,
    ) -> None:
        # Payload attempting to spoof owner_id must not override creator's ID
        payload = RecordCreate.model_validate(
            {
                "title": "Bob Incident Checklist",
                "description": "Prepare triage checklist.",
                "category": "Operations",
                "status": "In Review",
                "owner_id": self.alice["id"],
            }
        )
        self.assertFalse(hasattr(payload, "owner_id"))

        created = records_routes.create_record(payload, current_user=self.bob)
        self.assertEqual(self._get_record_owner_id(created["id"]), self.bob["id"])

    def test_bob_cannot_read_update_or_delete_alices_records(self) -> None:
        alice_record = records_routes.create_record(
            RecordCreate(
                title="Alice Confidential Audit",
                description="Internal SOC 2 evidence.",
                category="Compliance",
                status="Active",
            ),
            current_user=self.alice,
        )
        record_id = alice_record["id"]

        # Bob cannot read Alice's record
        with self.assertRaises(HTTPException) as get_ctx:
            records_routes.get_record(record_id, current_user=self.bob)
        self.assertEqual(get_ctx.exception.status_code, 404)

        # Bob cannot update Alice's record
        with self.assertRaises(HTTPException) as put_ctx:
            records_routes.update_record(
                RecordUpdate(
                    title="Tampered by Bob",
                    description="Unauthorized edit attempt.",
                    category="Compliance",
                    status="Completed",
                ),
                record_id=record_id,
                current_user=self.bob,
            )
        self.assertEqual(put_ctx.exception.status_code, 404)

        # Bob cannot delete Alice's record
        with self.assertRaises(HTTPException) as del_ctx:
            records_routes.delete_record(record_id, current_user=self.bob)
        self.assertEqual(del_ctx.exception.status_code, 404)

        # Alice's record remains intact
        fetched = records_routes.get_record(record_id, current_user=self.alice)
        self.assertEqual(fetched["title"], "Alice Confidential Audit")
        self.assertEqual(fetched["status"], "Active")

    def test_bob_list_and_search_never_expose_alices_records(self) -> None:
        records_routes.create_record(
            RecordCreate(
                title="Shared Keyword Security Review",
                description="Owned by Alice.",
                category="Compliance",
                status="Active",
            ),
            current_user=self.alice,
        )
        bob_record = records_routes.create_record(
            RecordCreate(
                title="Shared Keyword Backup Check",
                description="Owned by Bob.",
                category="Operations",
                status="Completed",
            ),
            current_user=self.bob,
        )

        # Bob's list returns only Bob's record
        bob_list = records_routes.get_records(current_user=self.bob)
        self.assertEqual([item["id"] for item in bob_list], [bob_record["id"]])

        # Bob's search returns only Bob's record
        bob_search = records_routes.search_records(
            query="Shared Keyword", current_user=self.bob
        )
        self.assertEqual([item["id"] for item in bob_search], [bob_record["id"]])

    def test_search_preserves_sql_injection_protection(self) -> None:
        records_routes.create_record(
            RecordCreate(
                title="Alice Secret Record",
                description="Should never leak via SQLi.",
                category="Access Control",
                status="Active",
            ),
            current_user=self.alice,
        )

        for payload in ("' OR '1'='1", "' OR 1=1 --", "%' OR owner_id IS NOT NULL --"):
            results = records_routes.search_records(
                query=payload, current_user=self.bob
            )
            self.assertEqual(results, [])

    def test_unknown_user_is_rejected_with_401(self) -> None:
        with self.assertRaises(HTTPException) as ctx:
            get_current_user("eve")
        self.assertEqual(ctx.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()
