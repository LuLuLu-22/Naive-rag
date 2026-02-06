import {NextRequest, NextResponse} from "next/server";
import {OpenAIEmbeddings} from "@langchain/openai";
import {db} from "@/db";
import {documentsTable} from "@/db/schema";
import {sql,desc,cosineDistance} from "drizzle-orm";

export async function POST(request: NextRequest){
    try{
        const {query} = await request.json();
        const embeddings = new OpenAIEmbeddings({
            apiKey: process.env.OPENAI_API_KEY,
            configuration:{
                baseURL:process.env.OPENAI_API_BASE}
        });
        const queryVector = await embeddings.embedQuery(query);
        const similarity = sql<number>`1-(${cosineDistance(documentsTable.embedding,queryVector)})`

        const candidates = await db.select({
            id:documentsTable.id,
            content:documentsTable.content,
            metadata:documentsTable.metadata,
            similarity:similarity,
        })
        .from(documentsTable)
        .orderBy(desc(similarity))
        .limit(20);

        if(candidates.length === 0){
            return NextResponse.json({
                success:true,
                data:[],
            });
        };
        let finalResult = [];

        try{
            const rerankResponse = await fetch('https://ai.676687.xyz/v1/rerank',{
            method:'POST',
            headers:{
                'Content-Type':'application/json',
                'Authorization':`Bearer ${process.env.RERANK_API_KEY}`,
            },
            body:JSON.stringify({
                model:"qwen3-rerank",
                query:query,
                document:candidates.map(c => c.content),
                top_n:5,
            })
        });
            if(!rerankResponse.ok){
                throw new Error("Rerank API 响应失败")
            }
            const rerankData = await rerankResponse.json();
            finalResult = rerankData.result.map((r: { index: number; relevance_score: number }) => ({
                ...candidates[r.index],
                similarity:r.relevance_score,
            })
            )
        }catch(rerankError){
            console.error("Rerank失败，返回粗排结果:",rerankError);
            finalResult = candidates.slice(0,5);
        }
        return NextResponse.json({
            success:true,
            data:finalResult,
        });
    }catch{
        return NextResponse.json(
            {error:"服务器错误"},
            {status:500},
        )
    }
}


