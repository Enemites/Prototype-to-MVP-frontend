import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/card';

const UserNotRegisteredError = () => {
  return (
    <div className="min-h-screen nx-page flex items-center justify-center px-4 py-16">
      <Card className="w-full max-w-lg p-6 md:p-8">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center justify-center w-14 h-14 mb-5 rounded-full border border-accent-danger/30 bg-accent-danger/10">
            <AlertTriangle className="w-6 h-6 text-accent-danger" />
          </div>
          <h1 className="text-3xl font-bold text-ink-1 mb-4">Access Restricted</h1>
          <p className="text-ink-2 mb-8">
            You are not registered to use this application. Please contact the app administrator to request access.
          </p>
          <div className="p-4 bg-surface-2/50 border border-white/10 rounded-[14px] text-sm text-ink-2 text-left">
            <p className="text-ink-1 font-semibold">If you believe this is an error, you can:</p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Verify you are logged in with the correct account</li>
              <li>Contact the app administrator for access</li>
              <li>Try logging out and back in again</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UserNotRegisteredError;
