import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { ConfigurationService } from "../configuration/configuration.service";

@Injectable()
export class AiAgentsConfigService implements OnModuleInit {
    private readonly logger = new Logger(AiAgentsConfigService.name);

    constructor(private readonly configService: ConfigurationService) {}

    onModuleInit() {
        this.logger.log("Registrando configurações do módulo ai-agents...");
        this.configService.registerModule({
            key: "ai_agents",
            labelI18nKey: "ai_agents:config.title",
            icon: "Cpu",
            category: "system",
            order: 90,
            items: [
                {
                    key: "openai_api_key",
                    type: "password",
                    labelI18nKey: "ai_agents:config.openai_api_key",
                    descriptionI18nKey: "ai_agents:config.openai_api_key_desc",
                    defaultValue: "",
                    scope: "GLOBAL"
                },
                {
                    key: "openai_model",
                    type: "select",
                    labelI18nKey: "ai_agents:config.openai_model",
                    descriptionI18nKey: "ai_agents:config.openai_model_desc",
                    options: ["gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"],
                    defaultValue: "gpt-4o",
                    scope: "GLOBAL"
                },
                {
                    key: "google_drive_folder_id",
                    type: "text",
                    labelI18nKey: "ai_agents:config.google_drive_folder_id",
                    descriptionI18nKey: "ai_agents:config.google_drive_folder_id_desc",
                    defaultValue: "",
                    scope: "GLOBAL"
                },
                {
                    key: "google_drive_credentials",
                    type: "textarea",
                    labelI18nKey: "ai_agents:config.google_drive_credentials",
                    descriptionI18nKey: "ai_agents:config.google_drive_credentials_desc",
                    defaultValue: "",
                    scope: "GLOBAL"
                }
            ]
        });
    }

    async getOpenAiApiKey(): Promise<string | undefined> {
        return this.configService.getValue("ai_agents", "openai_api_key");
    }

    async getOpenAiModel(): Promise<string> {
        const model = await this.configService.getValue("ai_agents", "openai_model");
        return model || "gpt-4o";
    }

    async getGoogleDriveFolderId(): Promise<string | undefined> {
        return this.configService.getValue("ai_agents", "google_drive_folder_id");
    }

    async getGoogleDriveCredentials(): Promise<string | undefined> {
        return this.configService.getValue("ai_agents", "google_drive_credentials");
    }
}
