from app.schemas.databases import Sample

SAMPLES = {
    sample.name: sample
    for sample in (
        Sample(
            name="campus",
            description="Students, courses and grades at a university.",
            tables=["departments", "students", "courses", "enrollments"],
        ),
        Sample(
            name="shop",
            description="Orders from a small online store.",
            tables=["customers", "products", "orders", "order_items", "payments"],
        ),
        Sample(
            name="clinic",
            description="Appointments and doctors at a clinic.",
            tables=["doctors", "patients", "rooms", "appointments"],
        ),
    )
}


def sample_path(name: str) -> str:
    return f"samples/{name}.sqlite"
