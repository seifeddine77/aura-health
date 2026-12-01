import pytest
from app.core.database import Base, engine
from app.main import _ensure_schema_and_demo_seed


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Ensure clean schema with all new columns/tables before any test module runs."""
    Base.metadata.drop_all(bind=engine)
    _ensure_schema_and_demo_seed()
    yield
