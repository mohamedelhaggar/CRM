'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  UserPlus,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X,
  Phone,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  normalizeArabicText,
  normalizePhone,
  SOURCE_LABELS,
} from '@/lib/utils';
import type { Contact, ContactSource } from '@/lib/types';
import { Badge, Button, Card, Input, Select } from './ui';

export function ContactsManager({
  workspaceId,
  initialContacts,
}: {
  workspaceId: string;
  initialContacts: Contact[];
}) {
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState('');
  const [rawPhone, setRawPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+20');
  const [source, setSource] = useState<ContactSource>('whatsapp');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phonePreview = useMemo(() => {
    if (!rawPhone.trim()) return '';
    return normalizePhone(rawPhone, countryCode).normalized;
  }, [rawPhone, countryCode]);

  const filteredContacts = useMemo(() => {
    const q = normalizeArabicText(query);
    if (!q) return contacts;
    return contacts.filter((c) => {
      const nameMatch = normalizeArabicText(c.full_name).includes(q);
      const phoneMatch = c.normalized_phone.toLowerCase().includes(q);
      return nameMatch || phoneMatch;
    });
  }, [contacts, query]);

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !rawPhone.trim()) return;

    const { normalized, countryCode: resolvedCode } = normalizePhone(
      rawPhone,
      countryCode
    );

    const duplicate = contacts.find((c) => c.normalized_phone === normalized);
    if (duplicate) {
      setError(
        `هذا الرقم مسجل بالفعل للعميل «${duplicate.full_name}» (${normalized}) — تم منع التكرار.`
      );
      return;
    }

    setSaving(true);
    setError(null);
    const supabase = createClient();

    const { data, error: insertErr } = await supabase
      .from('contacts')
      .insert({
        workspace_id: workspaceId,
        full_name: fullName.trim(),
        normalized_phone: normalized,
        country_code: resolvedCode,
        source,
      })
      .select('*')
      .single();

    if (insertErr || !data) {
      setError(
        insertErr?.code === '23505'
          ? 'هذا الرقم مسجل مسبقاً في مساحة العمل.'
          : insertErr?.message || 'تعذر حفظ العميل.'
      );
      setSaving(false);
      return;
    }

    setContacts((prev) => [data as Contact, ...prev]);
    setFullName('');
    setRawPhone('');
    setShowAdd(false);
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">دليل العملاء الموحّد</h1>
          <p className="text-sm text-slate-500 mt-1">
            توحيد تلقائي لأكواد الدول (+20 / +966 / +971)، منع تكرار الأرقام، وتتبع سجل
            المرتجعات لكل عميل
          </p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {showAdd ? 'إغلاق' : 'إضافة عميل جديد'}
        </Button>
      </div>

      {showAdd && (
        <Card className="p-5 border-emerald-200 bg-emerald-50/30">
          <form
            onSubmit={handleAddContact}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">اسم العميل</label>
              <Input
                required
                placeholder="مثال: عمر خالد السيد"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">كود الدولة</label>
              <Select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                <option value="+20">مصر (+20)</option>
                <option value="+966">السعودية (+966)</option>
                <option value="+971">الإمارات (+971)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                رقم الهاتف{' '}
                {phonePreview && (
                  <span className="text-emerald-700 font-normal" dir="ltr">
                    ({phonePreview})
                  </span>
                )}
              </label>
              <Input
                required
                dir="ltr"
                placeholder="01012345678 أو 0501234567"
                value={rawPhone}
                onChange={(e) => setRawPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">المصدر</label>
              <Select
                value={source}
                onChange={(e) => setSource(e.target.value as ContactSource)}
              >
                <option value="whatsapp">واتساب</option>
                <option value="instagram">إنستجرام</option>
                <option value="messenger">ماسنجر</option>
                <option value="store">متجر إلكتروني</option>
                <option value="manual">إدخال يدوي</option>
              </Select>
            </div>

            <div className="md:col-span-4 flex items-center justify-between gap-3 pt-1">
              <div>
                {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
              </div>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                حفظ العميل
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-3" />
            <Input
              className="pr-9"
              placeholder="ابحث بالاسم (عربي أو إنجليزي) أو رقم الهاتف..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Badge variant="secondary">إجمالي العملاء: {filteredContacts.length}</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-bold">العميل</th>
                <th className="py-3 px-4 font-bold">الرقم الموحّد</th>
                <th className="py-3 px-4 font-bold">المصدر</th>
                <th className="py-3 px-4 font-bold">طلبات ناجحة</th>
                <th className="py-3 px-4 font-bold">مرتجعات COD</th>
                <th className="py-3 px-4 font-bold">تقييم المخاطر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    لا توجد نتائج مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => {
                  const highRisk = contact.is_high_risk || contact.cod_return_count > 0;
                  return (
                    <tr key={contact.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {contact.full_name}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5" dir="ltr">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {contact.normalized_phone}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline">
                          {SOURCE_LABELS[contact.source] || contact.source}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700">
                        {contact.successful_orders_count}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-red-600">
                        {contact.cod_return_count}
                      </td>
                      <td className="py-3.5 px-4">
                        {highRisk ? (
                          <Badge variant="destructive">
                            <AlertTriangle className="h-3 w-3" />
                            مخاطر مرتجع عالية
                          </Badge>
                        ) : (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            موثوق
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
