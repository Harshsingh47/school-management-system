'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/EmptyState';
import { FormInput, SelectInput, ToggleSwitch } from '@/components/ui/FormFields';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, apiRequest } from '@/services/api';

interface SchoolProfile {
  id: string;
  code: string;
  name: string;
  board: string;
  affiliationNumber: string | null;
  email: string;
  phone: string;
  website: string | null;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  settings: {
    admissionNumberPrefix: string;
    employeeIdPrefix: string;
    feeReceiptPrefix: string;
    enableParentPortal: boolean;
    enableStudentPortal: boolean;
  } | null;
}

export default function SchoolSettingsPage() {
  const { hasPermission, refreshMe } = useAuth();
  const canEdit = hasPermission('school:settings:manage');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [schoolCode, setSchoolCode] = useState('');

  const [form, setForm] = useState({
    name: '',
    board: 'CBSE',
    affiliationNumber: '',
    email: '',
    phone: '',
    website: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    admissionNumberPrefix: 'ADM',
    employeeIdPrefix: 'EMP',
    feeReceiptPrefix: 'RCPT',
    enableParentPortal: true,
    enableStudentPortal: true,
  });

  useEffect(() => {
    apiRequest<SchoolProfile>('/school/profile')
      .then((res) => {
        setSchoolCode(res.code);
        setForm({
          name: res.name,
          board: res.board,
          affiliationNumber: res.affiliationNumber || '',
          email: res.email,
          phone: res.phone,
          website: res.website || '',
          addressLine1: res.addressLine1,
          city: res.city,
          state: res.state,
          pincode: res.pincode,
          admissionNumberPrefix: res.settings?.admissionNumberPrefix || 'ADM',
          employeeIdPrefix: res.settings?.employeeIdPrefix || 'EMP',
          feeReceiptPrefix: res.settings?.feeReceiptPrefix || 'RCPT',
          enableParentPortal: res.settings?.enableParentPortal ?? true,
          enableStudentPortal: res.settings?.enableStudentPortal ?? true,
        });
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load settings');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await apiRequest('/school/profile', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      await refreshMe();
      setMessage('School profile and settings saved successfully.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6 max-w-4xl">
        <LoadingSkeleton rows={6} />
      </Card>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <PageHeader
        title="School Profile & Settings"
        description={`Institutional identity, contact details, and tenant configuration${schoolCode ? ` (${schoolCode})` : ''}.`}
        actions={
          canEdit ? (
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Changes
            </Button>
          ) : undefined
        }
      />

      {!canEdit && (
        <AlertBanner
          type="info"
          message="You have read-only access to school settings."
        />
      )}
      {message && (
        <AlertBanner
          type="success"
          message={message}
          onDismiss={() => setMessage(null)}
        />
      )}
      {error && (
        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Institutional Identity</CardTitle>
            <CardDescription>
              Official school name, board affiliation, and contact information
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              id="set-name"
              label="School Name"
              required
              disabled={!canEdit}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <SelectInput
            id="set-board"
            label="Education Board"
            disabled={!canEdit}
            value={form.board}
            onChange={(e) => setForm({ ...form, board: e.target.value })}
          >
            <option value="CBSE">CBSE</option>
            <option value="ICSE">ICSE</option>
            <option value="STATE_BOARD">State Board</option>
            <option value="IB">IB</option>
            <option value="OTHER">Other</option>
          </SelectInput>
          <FormInput
            id="set-affiliation"
            label="Affiliation Number"
            disabled={!canEdit}
            value={form.affiliationNumber}
            onChange={(e) =>
              setForm({ ...form, affiliationNumber: e.target.value })
            }
          />
          <FormInput
            id="set-email"
            label="Official Email"
            type="email"
            required
            disabled={!canEdit}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <FormInput
            id="set-phone"
            label="Official Phone"
            required
            disabled={!canEdit}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <div className="sm:col-span-2">
            <FormInput
              id="set-website"
              label="Website URL"
              disabled={!canEdit}
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://yourschool.edu.in"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Campus Address</CardTitle>
            <CardDescription>Physical location used on reports and receipts</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-3">
            <FormInput
              id="set-addr"
              label="Address Line 1"
              disabled={!canEdit}
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
            />
          </div>
          <FormInput
            id="set-city"
            label="City"
            disabled={!canEdit}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <FormInput
            id="set-state"
            label="State"
            disabled={!canEdit}
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
          <FormInput
            id="set-pincode"
            label="Pincode"
            disabled={!canEdit}
            value={form.pincode}
            onChange={(e) => setForm({ ...form, pincode: e.target.value })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Prefixes &amp; Portal Controls</CardTitle>
            <CardDescription>
              Configure auto-generated ID formats and portal availability
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <FormInput
              id="set-adm-prefix"
              label="Admission Number Prefix"
              disabled={!canEdit}
              value={form.admissionNumberPrefix}
              onChange={(e) =>
                setForm({ ...form, admissionNumberPrefix: e.target.value })
              }
            />
            <FormInput
              id="set-emp-prefix"
              label="Employee ID Prefix"
              disabled={!canEdit}
              value={form.employeeIdPrefix}
              onChange={(e) =>
                setForm({ ...form, employeeIdPrefix: e.target.value })
              }
            />
            <FormInput
              id="set-rcpt-prefix"
              label="Fee Receipt Prefix"
              disabled={!canEdit}
              value={form.feeReceiptPrefix}
              onChange={(e) =>
                setForm({ ...form, feeReceiptPrefix: e.target.value })
              }
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <ToggleSwitch
              label="Parent Portal"
              description="Allow parents to sign in and view student updates."
              disabled={!canEdit}
              checked={form.enableParentPortal}
              onChange={(val) => setForm({ ...form, enableParentPortal: val })}
            />
            <ToggleSwitch
              label="Student Portal"
              description="Allow students to access timetable and results."
              disabled={!canEdit}
              checked={form.enableStudentPortal}
              onChange={(val) => setForm({ ...form, enableStudentPortal: val })}
            />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
