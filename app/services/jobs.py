"""Background job rows and Idempotency-Key handling."""

import hashlib

from sqlmodel import Session

from app.errors import AppError
from app.models import IdempotencyKey, Job
from app.tenancy import get_owned, tenant_id


def request_fingerprint(file_hashes: list[str]) -> str:
    return hashlib.sha256("|".join(file_hashes).encode()).hexdigest()


def start_job(
    session: Session,
    kind: str,
    file_hashes: list[str],
    idempotency_key: str | None,
) -> tuple[Job, bool]:
    digest = request_fingerprint(file_hashes)
    # The key column is the whole primary key, so prefix it with the owner. Two users may then
    # send the same Idempotency-Key without colliding or seeing each other's jobs.
    stored_key = f"{tenant_id(session) or ''}:{idempotency_key}" if idempotency_key else None
    if stored_key:
        existing = get_owned(session, IdempotencyKey, stored_key)
        if existing is not None:
            if existing.request_hash != digest:
                raise AppError(
                    409,
                    "CONFLICT",
                    "This Idempotency-Key was already used with a different payload.",
                )
            job = get_owned(session, Job, existing.job_id)
            if job is None:
                raise AppError(409, "CONFLICT", "Idempotency record has no job.")
            return job, True
    job = Job(kind=kind, status="queued", progress=0, idempotency_key=idempotency_key)
    session.add(job)
    session.commit()
    session.refresh(job)
    if stored_key:
        session.add(IdempotencyKey(key=stored_key, request_hash=digest, job_id=job.id))
        session.commit()
    return job, False
