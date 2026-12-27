'use client';

import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
    Users,
    DollarSign,
    Clock,
    ClipboardList,
    Wallet,
    FileText,
} from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { UserProfile } from '@/services/user-profile-service';
import { ProfileDataTab } from './ProfileDataTab';
import { CompensationTab } from './CompensationTab';
import { AttendanceTab } from './AttendanceTab';
import { LeaveTab } from './LeaveTab';
import { PayoutsTab } from './PayoutsTab';
import { HrRequestsTab } from './HrRequestsTab';

const FINANCIAL_FIGURES_TIMEOUT_MS = 5 * 60 * 1000;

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
    const [showFinancialFigures, setShowFinancialFigures] = useState(false);
    const [confirmRevealOpen, setConfirmRevealOpen] = useState(false);

    useEffect(() => {
        if (!showFinancialFigures) return;

        const timeoutId = window.setTimeout(
            () => setShowFinancialFigures(false),
            FINANCIAL_FIGURES_TIMEOUT_MS
        );
        return () => window.clearTimeout(timeoutId);
    }, [showFinancialFigures]);

    return (
        <>
            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                defaultValue="profile"
            >
                <TabsList className="w-full">
                    <TabsTrigger value="profile" className="flex-1">
                        <Users className="w-4 h-4 mr-2" />
                        Profile Data
                    </TabsTrigger>
                    <TabsTrigger value="compensation" className="flex-1">
                        <DollarSign className="w-4 h-4 mr-2" />
                        Compensation
                    </TabsTrigger>
                    <TabsTrigger value="payouts" className="flex-1">
                        <Wallet className="w-4 h-4 mr-2" />
                        Payouts
                    </TabsTrigger>
                    <TabsTrigger value="attendance" className="flex-1">
                        <Clock className="w-4 h-4 mr-2" />
                        Attendance
                    </TabsTrigger>
                    <TabsTrigger value="leave" className="flex-1">
                        <ClipboardList className="w-4 h-4 mr-2" />
                        Leaves
                    </TabsTrigger>
                    <TabsTrigger value="hr-requests" className="flex-1">
                        <FileText className="w-4 h-4 mr-2" />
                        HR Requests
                    </TabsTrigger>
                </TabsList>
                {(activeTab === 'compensation' || activeTab === 'payouts') && (
                    <div className="mt-4 flex items-center justify-end gap-3">
                        <Label htmlFor="show-financial-figures">
                            {showFinancialFigures
                                ? 'Hide financial figures'
                                : 'Show financial figures'}
                        </Label>
                        <Switch
                            id="show-financial-figures"
                            checked={showFinancialFigures}
                            onCheckedChange={(checked) => {
                                if (checked) {
                                    setConfirmRevealOpen(true);
                                } else {
                                    setShowFinancialFigures(false);
                                }
                            }}
                        />
                    </div>
                )}
                <ProfileDataTab
                    profile={profile}
                    displayEmail={displayEmail}
                    displayPhone={displayPhone}
                    displayRole={displayRole}
                    displayOrgType={displayOrgType}
                    displayDefaultCurrency={displayDefaultCurrency}
                />
                <CompensationTab
                    profile={profile}
                    showFinancialFigures={showFinancialFigures}
                />
                <PayoutsTab
                    profile={profile}
                    showFinancialFigures={showFinancialFigures}
                />
                <AttendanceTab profile={profile} />
                <LeaveTab profile={profile} />
                <TabsContent value="hr-requests" className="space-y-4">
                    <HrRequestsTab />
                </TabsContent>
            </Tabs>
            <AlertDialog
                open={confirmRevealOpen}
                onOpenChange={setConfirmRevealOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Show your financial figures?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Compensation and payout amounts will be visible for
                            five minutes, then hidden automatically.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                setShowFinancialFigures(true);
                                setConfirmRevealOpen(false);
                            }}
                        >
                            Show figures
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
