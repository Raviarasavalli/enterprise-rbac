export function asyncHandler(handler) {
    return function (req, res, next) {
        Promise.resolve()
            .then(() => handler(req, res, next))
            .catch(next);
    };
}