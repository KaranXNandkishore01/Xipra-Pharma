const express = require('express');
const router = express.Router();
const notificationsController = require('./notifications.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');

router.use(authMiddleware);

router.get('/notifications', notificationsController.getNotificationLogs);
router.post('/notifications/send', notificationsController.sendManualNotification);

module.exports = router;
