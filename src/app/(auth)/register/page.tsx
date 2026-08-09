'use client';

import { RegistrationWizard } from '@/components/auth/RegistrationWizard';

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <RegistrationWizard />
    </main>
  );
}
