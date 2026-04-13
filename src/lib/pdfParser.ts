/// <reference types="node" />
'use server';

if (typeof global !== "undefined" && !(global as any).DOMMatrix) {
  (global as any).DOMMatrix = class DOMMatrix {};
}
if (typeof global !== "undefined" && !(global as any).ImageData) {
  (global as any).ImageData = class ImageData {};
}
if (typeof global !== "undefined" && !(global as any).Path2D) {
  (global as any).Path2D = class Path2D {};
}

const pdfParse = require('pdf-parse/lib/pdf-parse.js');
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
export interface ParsedChunk {
  docName: string;
  sectionTitle: string;
  pageNumber: number;
  chunkText: string;
}

/**
 * Custom PDF parser that uses heuristics to split text by headings/sections.
 */
export async function parsePdfToChunks(
  fileBuffer: Buffer,
  docName: string
): Promise<Document[]> {
  
  const data = await pdfParse(fileBuffer, {
    pagerender: parsePage,
  });

  // The custom pagerender gives us text block separated by custom page markers
  const text = data.text;
  
  // Custom splitting logic: split by page first, then by potential headings
  const pages = text.split(/---PAGE_BREAK_(\d+)---/);
  
  const chunks: ParsedChunk[] = [];
  let currentPage = 1;

  for (let i = 0; i < pages.length; i++) {
    // split() with capture groups places the captured page number at every odd index
    if (i % 2 !== 0) {
      currentPage = parseInt(pages[i], 10);
      continue;
    }

    const block = pages[i].trim();
    if (!block) continue;

    // Split page text by double newlines or large spacing to treat them as distinct logical blocks
    const paragraphs = block.split(/\n\s*\n/);
    
    for (const para of paragraphs) {
      const cleanPara = para.replace(/\n/g, " ").trim();
      
      // Ignore very small artifacts
      if (cleanPara.length < 20) continue;

      // Ensure the section title is specifically derived from the first non-empty line
      const firstLineOfChunk = cleanPara;
      const sectionTitle = firstLineOfChunk.substring(0, 60).trim();

      chunks.push({
        docName,
        sectionTitle,
        pageNumber: currentPage,
        chunkText: cleanPara,
      });
    }
  }

  // Convert to LangChain Documents
  const documents: Document[] = [];

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 400,        // tokens approx ~300 words
    chunkOverlap: 50,      // preserve context between chunks
    separators: ["\n\n", "\n", ". ", " "],
  });

  for (const chunk of chunks) {
    if (chunk.chunkText.length < 20) continue;
    
    const subTexts = await splitter.splitText(chunk.chunkText);
    
    for (const subText of subTexts) {
      if (subText.length > 20) {
        documents.push(new Document({
          pageContent: subText,
          metadata: {
            docName: chunk.docName,
            sectionTitle: chunk.sectionTitle,
            pageNumber: chunk.pageNumber,
          },
        }));
      }
    }
  }

  return documents;
}

// Custom page rendering function for pdf-parse to inject page markers
function parsePage(pageData: any): Promise<string> {
  let render_options = {
    normalizeWhitespace: false,
    disableCombineTextItems: false,
  };
  return pageData.getTextContent(render_options).then(function(textContent: any) {
    let lastY, text = '';
    for (let item of textContent.items) {
      if (lastY == item.transform[5] || !lastY){
        text += item.str;
      } else {
        text += '\n' + item.str;
      }
      lastY = item.transform[5];
    }
    // Add page break marker
    const pageNum = pageData.pageNumber;
    return `\n\n---PAGE_BREAK_${pageNum}---\n\n` + text;
  });
}
