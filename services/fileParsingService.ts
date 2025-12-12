
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';

// Handle potentially different export structures (default vs named) from the CDN ESM build.
const pdfjs: any = (pdfjsLib as any).default || pdfjsLib;

// Ensure this version matches your package.json version exactly
if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

export const extractTextFromFile = async (file: File): Promise<string> => {
  const fileType = file.type;
  const fileName = file.name.toLowerCase();

  try {
    if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
      return await parsePdf(file);
    } else if (
      fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
      fileName.endsWith('.docx')
    ) {
      return await parseDocx(file);
    } else {
      throw new Error('Unsupported file type. Please upload a PDF or DOCX file.');
    }
  } catch (error) {
    console.error("File parsing error:", error);
    throw new Error("Failed to read file. Please ensure it is a valid PDF or DOCX document.");
  }
};

const parsePdf = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  // Load PDF
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  
  let fullText = '';
  
  // Create Tesseract worker
  const worker = await Tesseract.createWorker('eng');
  
  try {
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        
        // Render page to canvas for OCR
        const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR accuracy
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) continue;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Render PDF page into canvas context
        await page.render({ canvasContext: context, viewport: viewport }).promise;

        // Perform OCR on the canvas
        const { data: { text } } = await worker.recognize(canvas);
        
        // Clean up text
        fullText += text + '\n\n';
      }
  } catch (err) {
      console.error("OCR Error:", err);
      throw new Error("Failed to process PDF text.");
  } finally {
      await worker.terminate();
  }
  
  return fullText;
};

const parseDocx = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  
  const result = await mammoth.extractRawText({ arrayBuffer });
  
  if (!result.value && result.messages.length > 0) {
      console.warn("Mammoth messages:", result.messages);
  }

  return result.value;
};
