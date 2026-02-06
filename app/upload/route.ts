import {NextRequest, NextResponse} from "next/server";
import {OpenAIEmbeddings} from "@langchain/openai";
import {RecursiveCharacterTextSplitter} from "@langchain/textsplitters";
import {db} from "@/db";
import {documentsTable} from "@/db/schema";

export async function POST(request: NextRequest){
    try{
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if(!file){
            return NextResponse.json({error: "没有找到文件"}, {status: 400});
        }

        let fullText = '';
        const fileName = file.name.toLowerCase();

        if(fileName.endsWith('.txt')||
        fileName.endsWith('.md')||
        fileName.endsWith('.json')||
        fileName.endsWith('.cvs')){
            fullText = await file.text();
        }else{
            return NextResponse.json({error: "不支持的文件类型"}, {status: 400});
        }
        if(!fullText|| fullText.trim().length === 0){

        return NextResponse.json({error: "文件内容为空"}, {status: 400});
        }
        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 500,
            chunkOverlap: 50,
        });
        const chunks = await splitter.splitText(fullText);
        const embeddings = new OpenAIEmbeddings({
            apiKey: process.env.OPENAI_API_KEY,
            configuration:{baseURL: process.env.OPENAI_API_BASE}
        })
        const vector = await embeddings.embedDocuments(chunks);
        const recordsToInsert = chunks.map((chunk, index) => ({
            content: chunk,
            embedding: vector[index],
            metadata: JSON.stringify({
                source: fileName,
                type:file.type,
                createdAt: new Date().toISOString(),
            }),
        }));
        if(recordsToInsert.length > 0){
            await db.insert(documentsTable).values(recordsToInsert);
        }
        console.log(`文件${fileName}已插入数据库`,`生成了${chunks.length}个文件`);
        return NextResponse.json({
            success:true,
            message:"文件向量化成功",
            data:{
                fileName,
                chunksCount:chunks.length
            }
        });
        
    } catch {
        console.error("服务器错误")
        return NextResponse.json({error:"服务器错误"
        },
    {status:500}); 
    }
}
