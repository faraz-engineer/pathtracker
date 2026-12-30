"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Download,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { pageVariants } from "@/lib/motion";
import {
  DOC_TYPE_LABEL,
  validateUploadFile,
  type DocumentItem,
  type DocumentType,
} from "@/features/documents/validation";
import {
  createDocumentAction,
  deleteDocumentAction,
  getSignedDocumentUrlAction,
} from "@/features/documents/actions";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FormField, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";

interface DocumentsWorkspaceProps {
  initialDocuments: DocumentItem[];
}

export function DocumentsWorkspace({ initialDocuments }: DocumentsWorkspaceProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialDocuments);
  const [documents, setDocuments] = React.useState(initialDocuments);
  if (prevInitial !== initialDocuments) {
    setPrevInitial(initialDocuments);
    setDocuments(initialDocuments);
  }

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [signingId, setSigningId] = React.useState<string | null>(null);

  const handleDownloadSigned = async (doc: DocumentItem) => {
    setSigningId(doc.id);
    const res = await getSignedDocumentUrlAction(doc.id);
    setSigningId(null);

    if (!res.ok || !res.data?.signedUrl) {
      toast.error(res.error ?? "Unable to generate signed URL.");
      return;
    }

    window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const handleDelete = async (doc: DocumentItem) => {
    const prev = documents;
    setDocuments((curr) => curr.filter((d) => d.id !== doc.id));
    const res = await deleteDocumentAction(doc.id);
    if (!res.ok) {
      setDocuments(prev);
      toast.error(res.error ?? "Unable to delete document.");
      return;
    }
    toast.info(`Deleted "${doc.title}"`);
    router.refresh();
  };

  const columns: readonly DataTableColumn<DocumentItem>[] = [
    {
      key: "title",
      header: "Document",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <FileText className="text-accent h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="text-foreground font-medium">{row.title}</span>
            <span className="type-mono-num text-muted text-[11px]">{row.file_name}</span>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (row) => <Badge variant="neutral">{DOC_TYPE_LABEL[row.doc_type]}</Badge>,
    },
    {
      key: "version",
      header: "Version",
      render: (row) => (
        <span className="type-mono-num text-secondary text-xs">{row.version_label}</span>
      ),
    },
    {
      key: "storage",
      header: "Access",
      render: (row) =>
        row.storage_path ? (
          <Badge variant="accent" dot>
            Private Vault
          </Badge>
        ) : row.external_url ? (
          <Badge variant="info" dot>
            External Link
          </Badge>
        ) : (
          <Badge variant="neutral">Metadata</Badge>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.storage_path && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={signingId === row.id}
              onClick={() => handleDownloadSigned(row)}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Signed URL</span>
            </Button>
          )}
          {row.external_url && (
            <Button asChild size="sm" variant="outline">
              <a href={row.external_url} target="_blank" rel="noopener noreferrer">
                <span>Open</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          )}
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${row.title}`}
            onClick={() => handleDelete(row)}
            className="hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SectionHeader
          overline="Private Vault"
          title="Documents"
          description="Store CV versions, BS CS transcripts, and FFC letters as metadata/links or upload privately to Supabase Storage with 120-second signed URLs."
          action={
            <div className="flex items-center gap-2">
              <Badge variant="accent" dot>
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Private Bucket</span>
              </Badge>
              <Button type="button" variant="primary" onClick={() => setDrawerOpen(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Document</span>
              </Button>
            </div>
          }
        />

        {documents.length === 0 ? (
          <EmptyState
            title="No documents stored yet"
            description="Upload a PDF/PNG/JPG/DOCX (max 10 MB) to your private bucket or save a Google Drive / portfolio link."
            action={
              <Button type="button" variant="primary" onClick={() => setDrawerOpen(true)}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add First Document</span>
              </Button>
            }
          />
        ) : (
          <Card padding="default" spotlight={false}>
            <DataTable data={documents} columns={columns} getRowKey={(row) => row.id} />
          </Card>
        )}
      </motion.div>

      <AddDocumentDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function AddDocumentDrawer({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = React.useState("");
  const [docType, setDocType] = React.useState<DocumentType>("cv");
  const [versionLabel, setVersionLabel] = React.useState("v1.0");
  const [externalUrl, setExternalUrl] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }

    const check = validateUploadFile({
      name: selected.name,
      type: selected.type,
      size: selected.size,
    });
    if (!check.ok) {
      toast.error(check.error);
      e.target.value = "";
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Document title is required.");
      return;
    }

    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("docType", docType);
    fd.set("versionLabel", versionLabel.trim() || "v1.0");
    fd.set("externalUrl", externalUrl.trim());
    fd.set("notes", notes.trim());
    fd.set("fileName", file?.name ?? `${title.trim().replace(/\s+/g, "_")}.pdf`);
    if (file) {
      fd.set("file", file);
    }

    setSubmitting(true);
    const res = await createDocumentAction(fd);
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save document.");
      return;
    }

    toast.success(file ? "File uploaded to private vault" : "Document metadata saved");
    setTitle("");
    setExternalUrl("");
    setNotes("");
    setFile(null);
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DrawerHeader>
            <DrawerTitle>Add Document</DrawerTitle>
            <DrawerDescription>
              Upload a private file (PDF, PNG, JPG, DOCX up to 10 MB) or save an external link.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField id="doc-title" label="Title" required className="sm:col-span-2">
              <Input
                id="doc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. IT MTO CV (FFC + BS CS)"
              />
            </FormField>

            <FormField id="doc-ver" label="Version">
              <Input
                id="doc-ver"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="v1.0"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField id="doc-type" label="Document Type">
              <Select value={docType} onValueChange={(v) => setDocType(v as DocumentType)}>
                <SelectTrigger id="doc-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cv">CV / Resume</SelectItem>
                  <SelectItem value="transcript">Transcript</SelectItem>
                  <SelectItem value="certificate">Certificate</SelectItem>
                  <SelectItem value="apprenticeship_letter">Apprenticeship Letter</SelectItem>
                  <SelectItem value="passport_visa">Passport / Visa</SelectItem>
                  <SelectItem value="cover_letter">Cover Letter</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField id="doc-url" label="External Link (Optional)">
              <Input
                id="doc-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
              />
            </FormField>
          </div>

          <FormField
            id="doc-file"
            label="Private File Upload (Optional)"
            hint="Max 10 MB · PDF, PNG, JPG, or DOCX · Stored under your user_id folder"
          >
            <Input
              id="doc-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.docx"
              onChange={handleFileChange}
            />
          </FormField>

          <FormField id="doc-notes" label="Notes">
            <Input
              id="doc-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Target company or verification status..."
            />
          </FormField>

          <div className="bg-subtle border-hairline text-muted flex items-center gap-2 rounded-md border px-3 py-2 text-[11px]">
            <ShieldCheck className="text-accent h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Files are private-only and accessed via short-lived 120s signed URLs.</span>
          </div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={submitting}>
              Save Document
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
