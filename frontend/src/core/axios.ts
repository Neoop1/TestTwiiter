import axiosLib from "axios";
import { TOKEN } from "../constants/common-constants";

// We create the instance and name it 'instance' internally
const instance = axiosLib.create();

instance.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN);

    if (token && config.headers) {
        // ✅ The standard Bearer prefix
        config.headers["Authorization"] = `Bearer ${token}`;
    }
    
    return config;
}, (error) => {
    return Promise.reject(error);
});

instance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem(TOKEN);
        }
        return Promise.reject(error);
    }
);

// ✅ KEY FIX: Export the instance as a named export called 'axios'
export { instance as axios };