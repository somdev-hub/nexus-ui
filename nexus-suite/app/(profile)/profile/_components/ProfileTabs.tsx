'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Users, DollarSign, Clock, ClipboardList, Wallet, FileText } from 'lucide-react';
import type { UserProfile } from '@/lib/services/user-profile-service';
import { ProfileDataTab } from './ProfileDataTab';
import { CompensationTab } from './CompensationTab';
import { AttendanceTab } from './AttendanceTab';
import { LeaveTab } from './LeaveTab';
import { PayoutsTab } from './PayoutsTab';
import { HrRequestsTab } from './HrRequestsTab';

type ProfileTabsProps = {
    profile: UserProfile;
    displayEmail: string;
    displayPhone: string;
    displayRole: string;
    displayOrgType: string;
    displayDefaultCurrency: string;
};

export function ProfileTabs({
    profile,
    displayEmail,
    displayPhone,
    displayRole,
    displayOrgType,
    displayDefaultCurrency,
}: ProfileTabsProps) {
    const [activeTab, setActiveTab] = useState('profile');

    return (
        <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="profile">
            <TabsList className="w-full">
                <TabsTrigger value="profile" className="flex-1">
                    <Users className="w-4 h-4 mr-2" />
                    Profile Data
                </TabsTrigger>
                <TabsTrigger value="compensation" className="flex-1">
                    <DollarSign className="w-4 h-4 mr-2" />
                    Compensation Data
                </TabsTrigger>
                <TabsTrigger value="payouts" className="flex-1">
                    <Wallet className="w-4 h-4 mr-2" />
                    Payouts
                </TabsTrigger>
                <TabsTrigger value="attendance" className="flex-1">
                    <Clock className="w-4 h-4 mr-2" />
                    Attendance Data
                </TabsTrigger>
                <TabsTrigger value="leave" className="flex-1">
                    <ClipboardList className="w-4 h-4 mr-2" />
                    Leave Data
                </TabsTrigger>
                <TabsTrigger value="hr-requests" className="flex-1">
                    <FileText className="w-4 h-4 mr-2" />
                    HR Requests
                </TabsTrigger>
            </TabsList>
            <ProfileDataTab
                profile={profile}
                displayEmail={displayEmail}
                displayPhone={displayPhone}
                displayRole={displayRole}
                displayOrgType={displayOrgType}
                displayDefaultCurrency={displayDefaultCurrency}
            />
            <CompensationTab profile={profile} />
            <PayoutsTab profile={profile} />
            <AttendanceTab profile={profile} />
            <LeaveTab profile={profile} />
            <TabsContent value="hr-requests" className="space-y-4">
                <HrRequestsTab />
            </TabsContent>
        </Tabs>
    );
}
