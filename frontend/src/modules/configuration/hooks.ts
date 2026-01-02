import { useEffect, useState } from "react";
import axios from "axios";
import type { ConfigModule, ConfigItem } from "./types";

const API_URL = "http://localhost:3000/api/configuration/modules"; // Should be env var

export function useConfigurationModules() {
    const [modules, setModules] = useState<ConfigModule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchModules();
    }, []);

    const fetchModules = async () => {
        try {
            setLoading(true);
            const response = await axios.get<ConfigModule[]>(API_URL);
            setModules(response.data);
        } catch (err) {
            setError("Failed to load configuration modules");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return { modules, loading, error, refetch: fetchModules };
}

export function useModuleConfig(moduleKey: string | undefined) {
    const [config, setConfig] = useState<ConfigItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (moduleKey) {
            fetchConfig();
        }
    }, [moduleKey]);

    const fetchConfig = async () => {
        if (!moduleKey) return;
        try {
            setLoading(true);
            const response = await axios.get<ConfigItem[]>(`${API_URL}/${moduleKey}`);
            setConfig(response.data);
        } catch (err) {
            setError("Failed to load module configuration");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const saveConfig = async (values: { settingKey: string; value: string }[]) => {
        if (!moduleKey) return;
        await axios.put(`${API_URL}/${moduleKey}`, values);
        await fetchConfig(); // Reload to confirm
    };

    return { config, loading, error, saveConfig };
}
