import { useState, useCallback } from "react";
import { toast } from "sonner";

export interface PdfFile {
  id: string;
  name: string;
  file: File;
  url: string;
  createdAt: Date;
  summary?: string;
  isSummarizing?: boolean;
}

const SUMMARIZE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/summarize-pdf`;

export const usePdfTools = () => {
  const [pdfFiles, setPdfFiles] = useState<PdfFile[]>([]);
  const [selectedPdf, setSelectedPdf] = useState<PdfFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const uploadPdf = useCallback((file: File, autoSummarize: boolean = true, language: string = "en") => {
    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF file");
      return null;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast.error("File size must be less than 10MB");
      return null;
    }

    const newPdf: PdfFile = {
      id: crypto.randomUUID(),
      name: file.name,
      file,
      url: URL.createObjectURL(file),
      createdAt: new Date(),
      isSummarizing: autoSummarize, // Set to true if auto-summarizing
    };

    setPdfFiles((prev) => [newPdf, ...prev]);
    setSelectedPdf(newPdf);
    toast.success("PDF uploaded successfully");

    // Auto-summarize if enabled
    if (autoSummarize) {
      // Use setTimeout to allow state to update first
      setTimeout(async () => {
        try {
          const formData = new FormData();
          formData.append("pdf", file);
          formData.append("language", language);

          const response = await fetch(SUMMARIZE_URL, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: formData,
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || "Failed to summarize PDF");
          }

          const data = await response.json();

          setPdfFiles((prev) =>
            prev.map((p) =>
              p.id === newPdf.id ? { ...p, summary: data.summary, isSummarizing: false } : p
            )
          );

          setSelectedPdf((prev) => 
            prev?.id === newPdf.id ? { ...prev, summary: data.summary, isSummarizing: false } : prev
          );

          toast.success("PDF summarized automatically!");
        } catch (error) {
          console.error("Auto-summarization error:", error);
          toast.error(error instanceof Error ? error.message : "Auto-summarization failed");
          
          setPdfFiles((prev) =>
            prev.map((p) => (p.id === newPdf.id ? { ...p, isSummarizing: false } : p))
          );
        }
      }, 100);
    }

    return newPdf;
  }, []);

  const summarizePdf = useCallback(async (pdf: PdfFile, language: string = "en") => {
    setPdfFiles((prev) =>
      prev.map((p) => (p.id === pdf.id ? { ...p, isSummarizing: true } : p))
    );

    try {
      const formData = new FormData();
      formData.append("pdf", pdf.file);
      formData.append("language", language);

      const response = await fetch(SUMMARIZE_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to summarize PDF");
      }

      const data = await response.json();

      setPdfFiles((prev) =>
        prev.map((p) =>
          p.id === pdf.id ? { ...p, summary: data.summary, isSummarizing: false } : p
        )
      );

      if (selectedPdf?.id === pdf.id) {
        setSelectedPdf((prev) => prev ? { ...prev, summary: data.summary, isSummarizing: false } : null);
      }

      toast.success("PDF summarized!");
      return data.summary;
    } catch (error) {
      console.error("PDF summarization error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to summarize PDF");
      
      setPdfFiles((prev) =>
        prev.map((p) => (p.id === pdf.id ? { ...p, isSummarizing: false } : p))
      );
      
      return null;
    }
  }, [selectedPdf]);

  const removePdf = useCallback((id: string) => {
    setPdfFiles((prev) => {
      const pdf = prev.find((p) => p.id === id);
      if (pdf) {
        URL.revokeObjectURL(pdf.url);
      }
      return prev.filter((p) => p.id !== id);
    });
    
    setSelectedPdf((prev) => (prev?.id === id ? null : prev));
    toast.success("PDF removed");
  }, []);

  const downloadPdf = useCallback((pdf: PdfFile) => {
    const link = document.createElement("a");
    link.href = pdf.url;
    link.download = pdf.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Download started");
  }, []);

  const downloadSummary = useCallback((pdf: PdfFile) => {
    if (!pdf.summary) return;
    
    const blob = new Blob([pdf.summary], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${pdf.name.replace(".pdf", "")}_summary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Summary downloaded");
  }, []);

  const clearAll = useCallback(() => {
    pdfFiles.forEach((pdf) => URL.revokeObjectURL(pdf.url));
    setPdfFiles([]);
    setSelectedPdf(null);
  }, [pdfFiles]);

  return {
    pdfFiles,
    selectedPdf,
    isProcessing,
    setSelectedPdf,
    uploadPdf,
    removePdf,
    downloadPdf,
    downloadSummary,
    summarizePdf,
    clearAll,
    setIsProcessing,
  };
};
