import { useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";
import { FaSearch } from "react-icons/fa";
import { Online } from "@/components/Online";
import { Offline } from "@/components/Offline";
import api from "@/utils/axios";

const UserSearch = () => {
  const [query, setQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [userList, setUserList] = useState([]);
  const inputRef = useRef(null);

  const handleIconClick = () => {
    setIsExpanded(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  const handleBlur = () => {
    if (!query) {
      setIsExpanded(false);
    }
  };

  useEffect(() => {
    setUserList([]);
    if (!query) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const { signal } = controller;
      try {
        const response = await api.get(`search/${encodeURIComponent(query)}`, { signal });
        if (!signal.aborted) setUserList(response.data.users);
      } catch (error) {
        if (!signal.aborted) toast.error(error.response?.data?.message || "Wrong format");
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="relative flex items-center z-30">
      <FaSearch
        onClick={handleIconClick}
        size="22"
        className={`text-gray-600 cursor-pointer transition-transform duration-300 hover:text-emerald-600 ${
          isExpanded ? "transform translate-x-2" : ""
        }`}
      />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onBlur={handleBlur}
        placeholder="Search"
        className={`p-2 pr-0 font-base text-gray-600 placeholder-gray-600 transition-all duration-300 outline-0 bg-main-color ${
          isExpanded ? "w-48 opacity-100 ml-4 text-lg" : "w-0 opacity-0"
        }`}
        style={{ width: isExpanded ? "12rem" : "0" }}
      />
      {query && userList.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white shadow-lg border border-gray-300 rounded-lg z-50">
          <ul className="flex flex-col max-h-60 overflow-auto">
            {userList.map((user, index) => (
              <a
                key={user.username}
                className={`px-4 py-2 text-gray-700 hover:bg-gray-100 cursor-pointer flex gap-2 
                  ${index === 0 ? "rounded-t-lg" : ""} 
                  ${index === userList.length - 1 ? "rounded-b-lg" : ""}`}
                href={`/@/${user.username}`}
              >
                <div className="w-4 h-4 place-self-center">
                  {user.online ? <Online /> : <Offline />}
                </div>
                {user.username}
              </a>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default UserSearch;
