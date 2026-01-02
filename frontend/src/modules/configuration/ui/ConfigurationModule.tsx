import { Routes, Route } from "react-router-dom";
import { ConfigurationList } from "./ConfigurationList";
import { ConfigurationDetail } from "./ConfigurationDetail";

export function ConfigurationModule() {
    return (
        <Routes>
            <Route index element={<ConfigurationList />} />
            <Route path=":moduleKey" element={<ConfigurationDetail />} />
        </Routes>
    );
}
