import { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { RECEIVE_MESSAGE, SEND_MESSAGE } from "@/constants/game";

export const ChatRoom = ({ game_id }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  const { socket } = useAuth();

  const sender = localStorage.getItem("username");

  const handleSend = () => {
    if (input.trim()) {
      const message = { content: input };
      socket.emit(SEND_MESSAGE, { game_id, message });
      setInput("");
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  useEffect(() => {
    if (!socket) return;

    const receiveMessage = (message) => {
      setMessages((prevMessages) => [...prevMessages, message]);
    };

    socket.on(RECEIVE_MESSAGE, receiveMessage);
    return () => {
      socket.off(RECEIVE_MESSAGE, receiveMessage);
    };
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <Card className="w-full h-full shadow-lg flex flex-col">
      <CardHeader className="flex flex-col ml-2 p-2 text-gray-700">
        <CardTitle className="font-semibold text-gray-600">Chat room</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="flex-grow overflow-y-auto h-full no-scrollbar text-sm">
        <div className="flex flex-col">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex items-start ${
                message.sender === sender
                  ? "border-l-4 border-[#779952] pl-2"
                  : "pl-3"
              }`}
            >
              <div className="p-1 rounded-lg w-full break-words">
                <span className="font-bold text-gray-500 text-sm tracking-tight">
                  {message.sender}{" "}
                </span>
                <span className="text-gray-800 break-words">
                  {message.content}
                </span>
              </div>
            </div>
          ))}

          <div ref={messagesEndRef} />
        </div>
      </CardContent>
      <Separator />
      <CardFooter className="shadow-lg rounded-b-lg">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Send message..."
        />
      </CardFooter>
    </Card>
  );
};

ChatRoom.propTypes = {
  game_id: PropTypes.string.isRequired,
};
