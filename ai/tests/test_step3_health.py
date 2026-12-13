import sys
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.main import app  # noqa: E402


class AIHealthRouteTests(unittest.TestCase):
    def test_health_endpoint_returns_ok(self):
        with TestClient(app) as client:
            res = client.get("/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("service", body)
        self.assertIn("version", body)


if __name__ == "__main__":
    unittest.main()
