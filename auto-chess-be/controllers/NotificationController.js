const { sequelize, Notification } = require('../db/models')

class NotificationController {

    // @route [GET] /notification/
    // @desc get all notifications
    // @access Private
    async getAllNotification(req, res) {
        const my_id = req.user_id

        try {
            // source_id points to either a topic or a user. Keep notifications if the source was deleted.
            const rows = await sequelize.query(
                `
                SELECT n.*, u.username, t.topic_id, t.subject
                FROM notifications n
                LEFT JOIN users u ON n.type IN ('follow', 'inbox') AND u.user_id = n.source_id
                LEFT JOIN topics t ON n.type = 'forum' AND t.topic_id = n.source_id
                WHERE n.user_id = ?
                ORDER BY n.created_at DESC, n.notification_id DESC
                `,
                { replacements: [my_id], type: sequelize.QueryTypes.SELECT }
            )

            const data = rows.map(({ username, topic_id, subject, is_read, ...notification }) => ({
                ...notification,
                is_read: Boolean(is_read),
                ...(notification.type === 'forum' ? { topic_id, subject } : { username })
            }))
            return res.status(200).json({ success: true, data })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in getAllNotification: ${error.message}`
            })
        }
    }

    // @route [PATCH] /notification/mark-read/:notification_id
    // @desc mark 1 specific notification as read
    // @access Private
    async markReadSpecificNotification(req, res) {
        const { notification_id } = req.params
        const my_id = req.user_id

        try {
            const [updated] = await Notification.update(
                { is_read: true },
                { where: { notification_id, user_id: my_id } }
            )

            if (updated === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Notification not found.'
                })
            }

            return res.status(200).json({ success: true })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in markReadSpecificNotification: ${error.message}`
            })
        }
    }

    // @route [PATCH] /notification/mark-all-read
    // @desc mark all read
    // @access Private
    async markAllReadNotification(req, res) {
        const my_id = req.user_id

        try {
            await Notification.update(
                { is_read: true },
                { where: { user_id: my_id } }
            )

            return res.status(200).json({ success: true })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in markAllReadNotification: ${error.message}`
            })
        }
    }

    // @route [DELETE] /notification/
    // @desc delete all notifications
    // @access Private
    async deleteAllNotification(req, res) {
        const my_id = req.user_id

        try {
            await Notification.destroy({ where: { user_id: my_id } })

            return res.status(200).json({ success: true })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in deleteAllNotification: ${error.message}`
            })
        }
    }
}

module.exports = new NotificationController()