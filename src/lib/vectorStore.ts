import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { Embeddings } from "@langchain/core/embeddings";

// Custom wrapper to gracefully handle the user's NVIDIAEmbeddings syntax seamlessly
export class NVIDIAEmbeddings extends Embeddings {
  model: string;
  inputType: string;
  apiKey: string;

  constructor(fields: { model: string; inputType: string; apiKey?: string }) {
    super({});
    this.model = fields.model;
    this.inputType = fields.inputType;
    this.apiKey = fields.apiKey || process.env.NVIDIA_API_KEY || "";
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return this._embed(texts);
  }

  async embedQuery(text: string): Promise<number[]> {
    return (await this._embed([text]))[0];
  }

  private async _embed(texts: string[]): Promise<number[][]> {
    const body = {
      model: this.model,
      input: texts,
      input_type: this.inputType,
      encoding_format: "float"
    };

    const res = await fetch(`${process.env.NVIDIA_BASE_URL}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
        throw new Error(`NVIDIA Embeddings Error: ${await res.text()}`);
    }

    const json = await res.json();
    return json.data.map((d: any) => d.embedding);
  }
}

let vectorStoreProvider: MemoryVectorStore | null = null;

// Ensure that we always have a global instance loaded in memory
// Hack to hot-swap embeddings dynamically based on ingest vs chat requests
export async function getVectorStore(embeddings: NVIDIAEmbeddings): Promise<MemoryVectorStore> {
  if (vectorStoreProvider) {
    (vectorStoreProvider as any).embeddings = embeddings;
    return vectorStoreProvider;
  }

  console.log("Creating new Memory vector store...");
  vectorStoreProvider = await MemoryVectorStore.fromDocuments(
    [new Document({ pageContent: "Initialization document.", metadata: { system: true } })],
    embeddings
  );
  
  return vectorStoreProvider;
}

export async function addDocumentsToStore(docs: Document[], embeddings: NVIDIAEmbeddings) {
  const store = await getVectorStore(embeddings);
  await store.addDocuments(docs);
  return true;
}

export async function clearVectorStore(embeddings: NVIDIAEmbeddings) {
  console.log("Clearing Memory vector store...");
  vectorStoreProvider = await MemoryVectorStore.fromDocuments(
    [new Document({ pageContent: "Initialization document.", metadata: { system: true } })],
    embeddings
  );
  return true;
}

