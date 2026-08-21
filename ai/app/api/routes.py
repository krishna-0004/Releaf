# app/api/routes.py

from fastapi import (
    APIRouter,
    Depends,
    Request,
)

from app.core.security import (
    require_ai_service_auth,
)

from app.models.requests import (
    DocumentExtractionRequest,
    ServiceTestRequest,
)

from app.models.responses import (
    ExtractionResponse,
)

from app.services.extraction import (
    ExtractionService,
)


router = APIRouter(
    prefix="/api/v1",
    tags=["AI Service"],
)


@router.post(
    "/service/test",
    summary="Test authenticated backend-to-AI communication",
    dependencies=[
        Depends(require_ai_service_auth)
    ],
)
async def service_test(
    payload: ServiceTestRequest,
    request: Request,
) -> dict[str, str]:
    return {
        "status": "ok",
        "message": payload.message,
        "requestId":
            request.state.request_id,
    }


@router.post(
    "/documents/extract",
    response_model=ExtractionResponse,
    summary="Extract structured data from a document",
    dependencies=[
        Depends(require_ai_service_auth)
    ],
)
async def extract_document(
    payload: DocumentExtractionRequest,
    request: Request,
) -> ExtractionResponse:

    service = ExtractionService(
        request.app.state.settings,
        request.app.state.nvidia_provider,
    )

    semaphore = request.app.state.extraction_semaphore

    async with semaphore:
        result = await service.extract(
            document_id=
                payload.document_id,

            document_type=
                payload.document_type,

            document_url=
                str(payload.document_url),
        )

    return ExtractionResponse(
        status=result["status"],
        document_id=
            result["documentId"],
        document_type=
            result["documentType"],
        model=result["model"],
        fields=result["fields"],
        page_count=
            result["pageCount"],
        request_id=
            request.state.request_id,
    )