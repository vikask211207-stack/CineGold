function adminAuth(req, res, next) {
    if (!req.session || !req.session.admin) {
        return res.status(401).json({
            success: false,
            message: "Please login as admin first."
        });
    }

    next();
}

module.exports = adminAuth;