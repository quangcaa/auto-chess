import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { formatMessageTime } from "@/utils/timeUtils";
import { useAuth } from "@/contexts/AuthContext";
import { Loading } from "@/components/Loading";
import { RiSendPlane2Fill } from "react-icons/ri";
import { FaTrash } from "react-icons/fa";
import { IoIosWarning } from "react-icons/io";
import { useNavigate } from "react-router-dom";

export const Conversation = ({ userId, username, onUpdateLastMessage }) => {
  const navigate = useNavigate();
  const { socket } = useAuth();
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [inbox, setInbox] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);

  const addMessage = useCallback((message) => {
    setInbox((previous) => previous.some((row) => row.chat_id === message.chat_id)
      ? previous
      : [...previous, formatMessageTime(message)]);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const receive = (data) => {
      if (data.senderId !== userId) return;
      addMessage({
        chat_id: data.chatId,
        sender_id: data.senderId,
        receiver_id: data.receiverId,
        message: data.message,
        time: data.time,
      });
    };
    socket.on("receive_inbox_message", receive);
    return () => { socket.off("receive_inbox_message", receive); };
  }, [socket, userId, addMessage]);

  // function send message
  const sendMessage = async (userId, message) => {
    setLoadingSend(true);

    try {
      const res = await api.post(`/inbox/send-message/${userId}`, {
        message,
      });
      const data = await res.data;

      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoadingSend(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || loadingSend) return;
    const response = await sendMessage(userId, newMessage);
    if (response) {
      addMessage(response.data);
      onUpdateLastMessage(userId, username, newMessage, response.data.time);
      setNewMessage("");
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const fetchInbox = async () => {
      try {
        const { data } = await api.get(`/inbox/${userId}`, { signal });
        if (signal.aborted) return;
        const history = data.data.map(formatMessageTime);
        const ids = new Set(history.map((row) => row.chat_id));
        // Keep live messages received while the history request was pending.
        setInbox((live) => [...history, ...live.filter((row) => !ids.has(row.chat_id))]);
      } catch (error) {
        if (!signal.aborted) toast.error(error.response?.data?.message || "Something went wrong");
      } finally {
        if (!signal.aborted) setLoadingInbox(false);
      }
    };
    fetchInbox();
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [inbox]);

  // function delete inbox
  const handleDeleteInbox = async (e) => {
    e.preventDefault();
    try {
      const res = await api.delete(`/inbox/delete-inbox/${userId}`);

      if (res.status === 200) {
        navigate('/inbox', { replace: true })
        window.location.reload();
        toast.success("Deleted inbox successfully ;(");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="w-2/3 flex flex-col border-gray-100 justify-center items-center rounded-r-lg">
      {/* HEADER */}
      <div className="sticky top-0 flex flex-row px-5 justify-between items-center w-full bg-[#EDEBE8] py-[14px] border-b border-gray-300 z-10 rounded-tr-lg">
        <div className="flex flex-row gap-3 items-center">
          <p className="text-2xl ml-2">{username}</p>
        </div>
        <div className="flex flex-row gap-1">
          <div className="flex justify-center items-center hover:cursor-pointer hover:bg-white hover:rounded-md h-9 w-9 hover:p-2 hover:shadow-md group">
            <FaTrash
              className="h-4 w-4 text-gray-600 group-hover:text-red-600"
              onClick={handleDeleteInbox}
            />
          </div>
          <div className="flex justify-center items-center hover:cursor-pointer hover:bg-white hover:rounded-md h-9 w-9 hover:p-2 hover:shadow-md group">
            <IoIosWarning 
              className="h-5 w-5 text-gray-600 group-hover:text-red-600"
              onClick={() => navigate('/report?username=' + `${username}`)} 
            />
          </div>
        </div>
      </div>

      {/* MESSAGE */}
      <div className="flex w-full flex-1 overflow-y-auto overflow-x-hidden justify-center items-start py-3 bg-white">
        <div className="flex flex-col w-[95%] px-10 gap-1 overflow-auto">
          {loadingInbox ? (
            <Loading />
          ) : (
            inbox.map((item, index) => (
              <div
                key={item.chat_id}
                className={`flex flex-col gap-2 mb-1 justify-start ${
                  item.sender_id === userId ? "items-start" : "items-end"
                }`}
              >
                {(index === 0 ||
                  item.time.date !== inbox[index - 1].time.date) && (
                  <p className="self-center text-xs text-gray-700 px-3 py-1.5 rounded-md shadow-md border-b border-gray-300 bg-time-inbox">
                    {item.time.date}
                  </p>
                )}

                {/* MESSAGE */}
                <div
                  className={`w-fit max-w-[80%] py-[7px] px-[14px] rounded-md shadow-md border-b border-gray-300 text-sm ${
                    item.sender_id === userId
                      ? "bg-partner-inbox"
                      : "bg-my-inbox text-left"
                  }`}
                >
                  <p className="break-words">
                    {item.message}
                    <span className="text-gray-600 ml-5 text-xs">
                      {item.time.time}
                    </span>
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* SEND */}
      <form
        onSubmit={handleSendMessage}
        className="flex flex-row gap-3 items-center justify-between w-full h-[56px] px-4 py-2 bg-[#edebe8] border-t border-gray-300 mt-auto rounded-br-lg"
      >
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-grow h-[40px] px-4 py-2 text-sm bg-white rounded-3xl border border-gray-300 hover:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 placeholder-gray-500"
          placeholder="Type a message..."
          disabled={loadingSend}
        />

        <button
          type="submit"
          disabled={loadingSend || !newMessage.trim()}
          className="px-4 py-2 text-sm text-white bg-emerald-600 rounded-full hover:bg-emerald-800 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          <RiSendPlane2Fill className="size-6" />
        </button>
      </form>
    </div>
  );
};

Conversation.propTypes = {
  userId: PropTypes.number.isRequired,
  username: PropTypes.string.isRequired,
  onUpdateLastMessage: PropTypes.func.isRequired,
};
