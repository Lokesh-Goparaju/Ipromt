import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedDocument {
  title: string;
  content: string;
  format: "txt" | "pdf" | "docx";
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, "").trim() || "Imported Script";
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function importDocument(file: File): Promise<ImportedDocument> {
  const nameLower = file.name.toLowerCase();
  const title = stripExtension(file.name);

  if (nameLower.endsWith(".txt") || nameLower.endsWith(".md") || file.type === "text/plain") {
    const text = normalizeText(await file.text());
    if (!text) {
      throw new Error("The selected text file is empty.");
    }
    return { title, content: text, format: "txt" };
  }

  if (nameLower.endsWith(".pdf") || file.type === "application/pdf") {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      let lastY: number | null = null;
      let pageText = "";

      for (const item of textContent.items) {
        if (!("str" in item)) continue;
        const transform = "transform" in item ? item.transform : undefined;
        const y = Array.isArray(transform) ? transform[5] : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          pageText += "\n";
        } else if (pageText.length > 0 && !pageText.endsWith(" ") && !pageText.endsWith("\n")) {
          pageText += " ";
        }

        pageText += item.str;
        if (y !== null) lastY = y;
      }

      if (pageText.trim()) {
        pages.push(pageText.trim());
      }
    }

    const content = normalizeText(pages.join("\n\n"));
    if (!content) {
      throw new Error(
        "No readable text was found in this PDF. Scanned image-only PDFs are not supported."
      );
    }
    return { title, content, format: "pdf" };
  }

  if (
    nameLower.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const content = normalizeText(result.value ?? "");
    if (!content) {
      throw new Error("The selected DOCX file does not contain readable text.");
    }
    return { title, content, format: "docx" };
  }

  throw new Error(
    "Unsupported file format. Please import a .txt, .pdf, or .docx file."
  );
}
