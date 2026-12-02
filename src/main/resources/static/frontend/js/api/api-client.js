
export class ApiError extends Error {

    constructor(message, status, payload = null) {

        super(message);

        this.name = "ApiError";

        this.status = status;

        this.payload = payload;

    }

}


export async function apiRequest(
    endpoint,
    options = {}
) {

    if (
        typeof endpoint !== "string" ||
        endpoint.trim() === ""
    ) {

        throw new Error(
            "後端 API 尚未設定，請先確認並填入 API 路徑。"
        );

    }

    const headers = new Headers(
        options.headers || {}
    );

    if (
        options.body !== undefined &&
        !headers.has("Content-Type")
    ) {

        headers.set(
            "Content-Type",
            "application/json"
        );

    }

    const response = await fetch(endpoint, {

        ...options,

        headers,

        credentials: "include"

    });

    const contentType =
        response.headers.get("content-type") || "";

    const raw = await response.text();

    let payload = raw;

    if (
        contentType.includes("application/json") &&
        raw
    ) {

        try {

            payload = JSON.parse(raw);

        } catch {

            if (response.ok) {

                throw new ApiError(
                    "伺服器回傳的 JSON 格式不正確。",
                    response.status
                );

            }

        }

    }

    if (!response.ok) {

        let detail =
            `伺服器回應 ${response.status}`;

        if (
            payload !== null &&
            typeof payload === "object"
        ) {

            if (
                typeof payload.message === "string" &&
                payload.message.trim()
            ) {

                detail = payload.message;

            } else if (
                typeof payload.error === "string" &&
                payload.error.trim()
            ) {

                detail = payload.error;

            }

        }

        throw new ApiError(
            detail,
            response.status,
            payload
        );

    }

    return payload;

}
