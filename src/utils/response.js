// src/utils/response.js
export function success(res, data) {
    return res.json({ success: true, data, error: null });
}

export function failure(res, errorCode = "INTERNAL_ERROR", status = 400) {
    return res.status(status).json({ success: false, data: null, error: errorCode });
}
