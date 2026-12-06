"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import {
  Plus,
  Pencil,
  QrCode,
  Search,
  X,
  Printer,
  CheckCircle2,
  XCircle,
  User,
  Upload,
  Eye,
} from "lucide-react";
import {
  createStudent,
  updateStudent,
  toggleStudentActive,
} from "@/actions/students";
import { formatDate, formatDateInputValue } from "@/lib/utils";

export interface StudentRow {
  id: string;
  regNo: string;
  fullName: string;
  email: string | null;
  photoUrl: string | null;
  parentPhone: string;
  isActive: boolean;
  membershipValidUntil: string;
  isInCourt: boolean;
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function StudentsManager({
  students,
  nextRegNo,
}: {
  students: StudentRow[];
  nextRegNo: string;
}) {
  const [query, setQuery] = useState("");
  const [onlyInCourt, setOnlyInCourt] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [qrStudent, setQrStudent] = useState<StudentRow | null>(null);
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = students.filter((s) => {
    if (onlyInCourt && !s.isInCourt) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.regNo.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      (s.email && s.email.toLowerCase().includes(q)) ||
      s.parentPhone.includes(q)
    );
  });

  function openAddModal() {
    setEditingStudent(null);
    setPhotoPreview("");
    setFeedback(null);
    setModalOpen(true);
  }

  function openEditModal(student: StudentRow) {
    setEditingStudent(student);
    setPhotoPreview(student.photoUrl ?? "");
    setFeedback(null);
    setModalOpen(true);
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhotoPreview(dataUrl);
    } catch {
      setFeedback({ success: false, message: "Could not read selected image." });
    }
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("photoUrl", photoPreview);
    startTransition(async () => {
      const res = editingStudent
        ? await updateStudent(formData)
        : await createStudent(formData);
      setFeedback(res);
      if (res.success) {
        setModalOpen(false);
      }
    });
  }

  function handleToggleActive(student: StudentRow) {
    startTransition(async () => {
      const res = await toggleStudentActive(student.id, !student.isActive);
      setFeedback(res);
    });
  }

  const defaultValidDate = formatDateInputValue(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Student Enrollment &amp; QR IDs
          </h1>
          <p className="text-sm text-blue-200/80">
            Manage student profiles, photos, emails, court time, and QR ID cards.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" />
          Enroll Student
        </button>
      </div>

      {feedback && (
        <div
          className={`no-print flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Inside Court Filter */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Reg No, name, email, or parent phone..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>

        <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-sm">
          <button
            type="button"
            onClick={() => setOnlyInCourt(false)}
            className={`rounded-lg px-3 py-2 transition ${
              !onlyInCourt
                ? "bg-zinc-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            All ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyInCourt(true)}
            className={`rounded-lg px-3 py-2 transition ${
              onlyInCourt
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Inside Court ({students.filter((s) => s.isInCourt).length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="no-print overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Reg No</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Valid Until</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No students match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const isExpired =
                    new Date(student.membershipValidUntil) < new Date();
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/students/${student.id}`}
                          className="flex items-center gap-3 group"
                        >
                          {student.photoUrl ? (
                            <img
                              src={student.photoUrl}
                              alt={student.fullName}
                              className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                              <User className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-slate-900 group-hover:text-orange-600">
                                {student.fullName}
                              </p>
                              {student.isInCourt && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  In Court
                                </span>
                              )}
                            </div>
                            {student.email && (
                              <p className="text-xs text-slate-500">
                                {student.email}
                              </p>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                        {student.regNo}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {student.parentPhone}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-medium ${
                            isExpired ? "text-rose-600" : "text-slate-700"
                          }`}
                        >
                          {formatDate(student.membershipValidUntil)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleActive(student)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            student.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {student.isActive ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {student.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/students/${student.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5 text-orange-600" />
                            Profile
                          </Link>
                          <button
                            type="button"
                            onClick={() => setQrStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <QrCode className="h-3.5 w-3.5 text-orange-600" />
                            QR ID
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingStudent ? "Edit Student" : "Enroll New Student"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {editingStudent && (
                <input type="hidden" name="id" value={editingStudent.id} />
              )}

              {/* Photo Upload */}
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Student preview"
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-orange-500/40"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                    <User className="h-6 w-6" />
                  </div>
                )}
                <div className="flex-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5 text-orange-600" />
                    {photoPreview ? "Change Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview("")}
                      className="ml-2 text-xs text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                  <p className="mt-1 text-[11px] text-slate-500">
                    Optional passport/avatar photo
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold uppercase text-slate-600">
                    <span>Registration No</span>
                    {!editingStudent && (
                      <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-700">
                        Auto
                      </span>
                    )}
                  </label>
                  <input
                    name="regNo"
                    required
                    readOnly={!editingStudent}
                    defaultValue={editingStudent ? editingStudent.regNo : nextRegNo}
                    placeholder={nextRegNo}
                    className={`w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm uppercase focus:border-orange-500 focus:outline-none ${
                      !editingStudent ? "bg-slate-100 text-slate-700" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Full Name
                  </label>
                  <input
                    name="fullName"
                    required
                    defaultValue={editingStudent?.fullName ?? ""}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Email Address
                </label>
                <input
                  name="email"
                  type="email"
                  defaultValue={editingStudent?.email ?? ""}
                  placeholder="student@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Parent WhatsApp (10 Digits)
                </label>
                <input
                  name="parentPhone"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  defaultValue={editingStudent?.parentPhone ?? ""}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Membership Valid Until
                </label>
                <input
                  name="membershipValidUntil"
                  type="date"
                  required
                  defaultValue={
                    editingStudent
                      ? formatDateInputValue(editingStudent.membershipValidUntil)
                      : defaultValidDate
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={editingStudent ? editingStudent.isActive : true}
                  className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                Student is Active
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {isPending
                    ? "Saving..."
                    : editingStudent
                      ? "Save Changes"
                      : "Enroll Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable QR ID Card Modal */}
      {qrStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Printable QR ID Card
              </h2>
              <button
                type="button"
                onClick={() => setQrStudent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Card Content */}
            <div className="overflow-hidden rounded-2xl border-2 border-orange-600 bg-white text-center">
              <div className="flex items-center justify-center gap-2 bg-[#12306b] px-4 py-3">
                <img
                  src="/logo.jpeg"
                  alt="Mount Carmel Badminton"
                  className="h-8 w-12 rounded-md object-cover"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                  Mount Carmel Badminton
                </span>
              </div>

              <div className="flex flex-col items-center p-5">
                {qrStudent.photoUrl && (
                  <img
                    src={qrStudent.photoUrl}
                    alt={qrStudent.fullName}
                    className="mb-2 h-16 w-16 rounded-full object-cover ring-2 ring-orange-500"
                  />
                )}
                <h3 className="text-lg font-bold text-slate-900">
                  {qrStudent.fullName}
                </h3>
                <span className="mt-1 rounded-full bg-orange-600 px-3 py-0.5 font-mono text-xs font-bold text-white">
                  {qrStudent.regNo}
                </span>

                <div className="my-4 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
                  <QRCode value={qrStudent.regNo} size={156} />
                </div>

                <p className="text-xs text-slate-500">
                  Scan at court entrance for In / Out attendance
                </p>
              </div>
            </div>

            <div className="no-print mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
              >
                <Printer className="h-4 w-4" />
                Print ID Card
              </button>
              <button
                type="button"
                onClick={() => setQrStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
