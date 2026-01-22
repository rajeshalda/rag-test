import 'dotenv/config';
import { RAGApplicationBuilder, LocalPathLoader } from '@llm-tools/embedjs';
import { AzureOpenAiEmbeddings, AzureOpenAi } from '@llm-tools/embedjs-openai';
import { LanceDb } from '@llm-tools/embedjs-lancedb';
import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';

class RAGSystem {
  private ragApplication: any;

  constructor() {
    if (!process.env.AZURE_OPENAI_API_KEY || !process.env.AZURE_OPENAI_ENDPOINT) {
      console.error('❌ Azure OpenAI configuration missing. Please set environment variables:');
      console.error('   - AZURE_OPENAI_API_KEY');
      console.error('   - AZURE_OPENAI_ENDPOINT');
      console.error('   - AZURE_OPENAI_DEPLOYMENT_NAME (optional)');
      process.exit(1);
    }
  }

  async initialize() {
    console.log('🚀 Initializing RAG system...');

    console.log('🔧 Debug - Azure OpenAI Configuration:');
    console.log('   Endpoint:', process.env.AZURE_OPENAI_ENDPOINT);
    console.log('   Instance Name:', process.env.AZURE_OPENAI_ENDPOINT!.split('//')[1].split('.')[0]);
    console.log('   Chat Deployment:', process.env.AZURE_OPENAI_DEPLOYMENT_NAME);
    console.log('   Embedding Deployment:', process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT_NAME);
    console.log('   API Version:', process.env.AZURE_OPENAI_API_VERSION);

    this.ragApplication = await new RAGApplicationBuilder()
      .setVectorDatabase(new LanceDb({ path: './vector-db' }))
      .setModel(new AzureOpenAi({
        azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY!,
        azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT!.split('//')[1].split('.')[0],
        azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME!,
        azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION!
      }))
      .setEmbeddingModel(new AzureOpenAiEmbeddings({
        azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY!,
        azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT!.split('//')[1].split('.')[0],
        azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT_NAME!,
        azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION!
      }))
      .build();

    console.log('✅ RAG system initialized');
  }

  async loadDocuments() {
    console.log('📄 Loading documents...');

    const dataDir = path.join(__dirname, '..', 'data');
    const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.txt'));

    if (files.length === 0) {
      console.error('❌ No .txt files found in data directory');
      return false;
    }

    for (const file of files) {
      const filePath = path.join(dataDir, file);
      console.log(`   Loading: ${file}`);
      
      try {
        const loader = new LocalPathLoader({ path: filePath });
        await this.ragApplication.addLoader(loader);
        console.log(`   ✅ Successfully added loader for ${file}`);
        
        // Check if the file exists and has content
        const fileContent = fs.readFileSync(filePath, 'utf8');
        console.log(`   📊 File size: ${fileContent.length} characters`);
        console.log(`   📝 Preview: "${fileContent.substring(0, 100)}..."`);
      } catch (error) {
        console.error(`❌ Error loading ${file}:`, error);
        return false;
      }
    }

    console.log(`✅ Loaded ${files.length} document(s)`);
    
    // Process all documents and create embeddings
    console.log('🔄 Processing embeddings...');
    try {
      // In EmbedJS, documents are processed when you query or when you explicitly call methods
      // Let's try to force processing by making a simple query
      console.log('   🔧 Attempting to trigger document processing...');
      
      // Try different methods to trigger processing
      const methods = [
        () => this.ragApplication.addDocuments?.(),
        () => this.ragApplication.processDocuments?.(),
        () => this.ragApplication.query('initialization test', { numSources: 1 })
      ];
      
      for (let i = 0; i < methods.length; i++) {
        try {
          if (methods[i]) {
            await methods[i]();
            console.log(`   ✅ Method ${i + 1} succeeded`);
            break;
          }
        } catch (err) {
          console.log(`   ⚠️  Method ${i + 1} failed:`, err instanceof Error ? err.message : String(err));
        }
      }
    } catch (error) {
      console.log('   ⚠️  Error during document processing:', error instanceof Error ? error.message : String(error));
    }
    
    // Wait a bit for async processing
    console.log('   ⏳ Waiting for background processing...');
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait longer
    
    // Try to get some info about what's in the vector store
    console.log('🔍 Checking vector database...');
    try {
      const testResult = await this.ragApplication.query('TechCorp test query');
      console.log(`   Embeddings processed: ${testResult.sources ? testResult.sources.length : 0} chunks found`);
      
      if (testResult.sources && testResult.sources.length > 0) {
        console.log('   📚 Sample chunk:', testResult.sources[0].pageContent?.substring(0, 150));
      } else {
        console.log('   🔍 Let me try a different query approach...');
        const testResult2 = await this.ragApplication.query('company information');
        console.log(`   Alternative query result: ${testResult2.sources ? testResult2.sources.length : 0} chunks found`);
      }
    } catch (error) {
      console.log('   ⚠️  Could not verify embeddings:', error instanceof Error ? error.message : String(error));
    }
    
    return true;
  }

  async query(question: string) {
    console.log('\\n🔍 Processing query...');
    
    try {
      const result = await this.ragApplication.query(question);
      
      console.log('\\n🔍 Debug - Full result structure:');
      console.log('Keys:', Object.keys(result));
      console.log('Sources found:', result.sources ? result.sources.length : 'No sources property');
      
      console.log('\\n📝 Answer:');
      console.log(result.content);
      
      if (result.sources && result.sources.length > 0) {
        console.log('\\n📚 Sources Used:');
        result.sources.forEach((source: any, index: number) => {
          console.log(`\\n   📖 Source ${index + 1}:`);
          console.log(`      File: ${source.source || source.metadata?.source || 'Unknown'}`);
          if (source.pageContent) {
            console.log(`      Content: "${source.pageContent.substring(0, 200)}..."`);
          }
          if (source.metadata) {
            console.log(`      Metadata:`, JSON.stringify(source.metadata, null, 2));
          }
        });
      } else {
        console.log('\\n⚠️  No sources found - this suggests the retrieval isn\'t working properly');
        console.log('   The answer above is likely a generic response from the LLM');
      }
    } catch (error) {
      console.error('❌ Error processing query:', error);
    }
  }

  async startCLI() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log('\\n🎯 RAG System Ready! Ask your questions (type "exit" to quit):');

    const askQuestion = () => {
      rl.question('\\n❓ Your question: ', async (question) => {
        if (question.toLowerCase() === 'exit') {
          rl.close();
          return;
        }

        if (question.trim()) {
          await this.query(question);
        }

        askQuestion();
      });
    };

    askQuestion();
  }
}

async function main() {
  console.log('🤖 RAG Test System Starting...');
  
  const ragSystem = new RAGSystem();
  
  try {
    await ragSystem.initialize();
    
    const documentsLoaded = await ragSystem.loadDocuments();
    if (!documentsLoaded) {
      console.error('❌ Failed to load documents. Exiting...');
      process.exit(1);
    }
    
    await ragSystem.startCLI();
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}