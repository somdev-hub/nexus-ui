export interface UserPreference {
    userPreferenceId: number;
    userId: number;
    settingName: string;
    key: string;
    value: unknown;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface UserPreferenceInput {
    key: string;
    value: unknown;
}
