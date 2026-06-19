import { extractDocumentText, getDocumentsData } from "@/actions/documents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DocumentUpload } from "@/features/documents/document-upload";

export default async function DocumentsPage() {
  const documents = await getDocumentsData();
  const openAIConfigured = Boolean(process.env.OPENAI_API_KEY);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">Document AI</h2>
        <p className="mt-2 text-sm text-muted-foreground">Upload statements, paystubs, PDFs, and images, then extract transactions, income, expenses, and debt information.</p>
      </div>

      {!openAIConfigured ? <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">Add `OPENAI_API_KEY` to enable multimodal extraction. Upload and storage remain available.</div> : null}

      <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Secure upload</CardTitle>
            <CardDescription>Files are stored in Supabase Storage using server-side credentials only.</CardDescription>
          </CardHeader>
          <CardContent>
            <DocumentUpload />
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader><CardTitle>Document library</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {documents.length ? documents.map((document) => (
              <div key={document.id} className="rounded-lg border p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div><p className="font-medium">{document.fileName}</p><div className="mt-1 flex items-center gap-2"><Badge tone={document.status === "EXTRACTED" ? "success" : document.status === "FAILED" ? "danger" : "info"}>{document.status}</Badge><span className="text-sm text-muted-foreground">{document.kind.toLowerCase()}</span></div></div>
                  <span className="text-sm text-muted-foreground">{Math.round(document.sizeBytes / 1024)} KB</span>
                </div>
                <form action={extractDocumentText} className="mt-4 grid gap-3">
                  <input type="hidden" name="documentId" value={document.id} />
                  <div className="grid gap-2">
                    <Label htmlFor={`rawText-${document.id}`}>Optional context</Label>
                    <Textarea id={`rawText-${document.id}`} name="rawText" placeholder="Add context only when the document needs clarification." />
                  </div>
                  <Button type="submit" variant="outline" disabled={!openAIConfigured}>Extract PDF/image</Button>
                </form>
                {document.extraction ? (
                  <div className="mt-4 grid gap-2">
                    <p className="text-xs text-muted-foreground">Confidence {document.extraction.confidence ? `${Math.round(Number(document.extraction.confidence) * 100)}%` : "not reported"} · {document.extraction.model ?? "model not recorded"}</p>
                    <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(document.extraction.extractedData, null, 2)}</pre>
                  </div>
                ) : null}
              </div>
            )) : <EmptyState title="No documents" body="Upload a statement, paystub, receipt, image, or PDF to begin extraction." />}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
