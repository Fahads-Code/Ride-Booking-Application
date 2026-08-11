import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export const SocketDataContext = createContext();

const SocketContext = ({ children }) => {
    const socketRef = useRef(null);
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const listenersRef = useRef(new Map());
    const pendingMessagesRef = useRef([]);
    const lastJoinRef = useRef(null);

    useEffect(() => {
        const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";
        const socketInstance = io(socketUrl, {
            transports: ["websocket"],
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socketRef.current = socketInstance;
        setSocket(socketInstance);

        listenersRef.current.forEach((callbacks, eventName) => {
            callbacks.forEach((callback) => socketInstance.on(eventName, callback));
        });

        socketInstance.on("connect", () => {
            console.log("Socket connected:", socketInstance.id);
            setIsConnected(true);

            if (lastJoinRef.current) {
                socketInstance.emit("join", lastJoinRef.current);
            }

            if (pendingMessagesRef.current.length > 0) {
                pendingMessagesRef.current.forEach(([eventName, data]) => {
                    socketInstance.emit(eventName, data);
                });
                pendingMessagesRef.current = [];
            }
        });

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected");
            setIsConnected(false);
        });

        socketInstance.on("connect_error", (error) => {
            console.error("Socket connection error:", error);
            setIsConnected(false);
        });

        return () => {
            socketInstance.off("connect");
            socketInstance.off("disconnect");
            socketInstance.off("connect_error");
            socketInstance.disconnect();
            socketRef.current = null;
            setSocket(null);
        };
    }, []);

    const sendMessage = useCallback((eventName, data) => {
        if (eventName === "join") {
            lastJoinRef.current = data;
        }

        if (!socketRef.current) {
            pendingMessagesRef.current.push([eventName, data]);
            return;
        }

        socketRef.current.emit(eventName, data);
    }, []);

    const receiveMessage = useCallback((eventName, callback) => {
        const callbacks = listenersRef.current.get(eventName) || new Set();
        callbacks.add(callback);
        listenersRef.current.set(eventName, callbacks);

        if (socketRef.current) {
            socketRef.current.on(eventName, callback);
        }

        return () => {
            const set = listenersRef.current.get(eventName);
            if (set) {
                set.delete(callback);
                if (set.size === 0) {
                    listenersRef.current.delete(eventName);
                }
            }

            socketRef.current?.off(eventName, callback);
        };
    }, []);

    return (
        <SocketDataContext.Provider value={{ socket, isConnected, sendMessage, receiveMessage }}>
            {children}
        </SocketDataContext.Provider>
    );
};

export default SocketContext;
