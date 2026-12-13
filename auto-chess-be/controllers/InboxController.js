const { RECEIVE_INBOX_MESSAGE } = require('../socket/message')
const { sequelize, Chat } = require('../db/models')
const { Op } = require('sequelize')

function directConversation(userId, peerId) {
    return {
        game_id: null,
        [Op.or]: [
            { sender_id: userId, receiver_id: peerId },
            { sender_id: peerId, receiver_id: userId }
        ]
    }
}

class InboxController {
    // @route [GET] /inbox
    // @desc Get all inbox
    // @access Private
    async getAllInbox(req, res) {
        const my_id = req.user_id
        try {
            // Resolve the latest direct message per peer, even when timestamps coincide.
            const chatUsers = await sequelize.query(
                `
                SELECT u.user_id, u.username AS user_name, u.online,
                       c.time AS last_message_time, c.message AS last_message
                FROM (
                    SELECT DISTINCT CASE WHEN sender_id = :me THEN receiver_id ELSE sender_id END AS peer_id
                    FROM chats
                    WHERE game_id IS NULL AND (sender_id = :me OR receiver_id = :me)
                ) peers
                JOIN users u ON u.user_id = peers.peer_id
                JOIN chats c ON c.chat_id = (
                    SELECT m.chat_id
                    FROM chats m
                    WHERE m.game_id IS NULL AND (
                        (m.sender_id = :me AND m.receiver_id = peers.peer_id) OR
                        (m.sender_id = peers.peer_id AND m.receiver_id = :me)
                    )
                    ORDER BY m.time DESC, m.chat_id DESC
                    LIMIT 1
                )
                ORDER BY c.time DESC, c.chat_id DESC
                `,
                { replacements: { me: my_id }, type: sequelize.QueryTypes.SELECT }
            )

            return res.status(200).json({
                success: true,
                data: chatUsers
            })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in getAllInbox: ${error.message}`
            })
        }
    }


    // @route [GET] /inbox/:userId
    // @desc Get conversation
    // @access Private
    async getInboxMessage(req, res) {
        const my_id = req.user_id
        const other_user_id = req.params.userId

        try {
            const messages = await Chat.findAll({
                where: directConversation(my_id, other_user_id),
                order: [['time', 'ASC'], ['chat_id', 'ASC']],
                raw: true
            })

            return res.status(200).json({
                success: true,
                data: messages
            })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in getConversation: ${error.message}`
            })
        }
    }

    // @route [DELETE] /inbox/delete-inbox/:userId
    // @desc Delete an inbox
    // @access Private
    async deleteInbox(req, res) {
        const my_id = req.user_id
        const other_user_id = req.params.userId

        try {
            const deletedCount = await Chat.destroy({
                where: directConversation(my_id, other_user_id)
            })

            if (deletedCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'No chats found to delete'
                })
            }

            return res.status(200).json({
                success: true,
                message: 'Inbox deleted successfully'
            })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in deleteInbox: ${error.message}`
            })
        }
    }

    // @route POST /inbox/send-message/:userId
    // @desc Send message from the current user to another user
    // @access Private
    async sendMessage(req, res) {
        const my_id = req.user_id
        const other_user_id = req.params.userId
        const { message } = req.body

        if (typeof message !== 'string' || message.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Message content cannot be empty'
            })
        }

        try {
            const newMessage = await Chat.create({
                sender_id: my_id,
                receiver_id: Number(other_user_id),
                message,
                time: new Date(),
                game_id: null
            })

            req.app.get('io').to('inbox:' + newMessage.receiver_id).emit(RECEIVE_INBOX_MESSAGE, {
                chatId: newMessage.chat_id,
                senderId: my_id,
                senderName: req.username,
                receiverId: newMessage.receiver_id,
                message,
                time: newMessage.time,
            })

            return res.status(201).json({
                success: true,
                data: newMessage
            })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in sendMessage: ${error.message}`
            })
        }
    }
}

module.exports = new InboxController()