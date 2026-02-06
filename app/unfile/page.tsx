'use client'
import{ useState } from 'react';

export default function Upload() {
    const [file,setFile] = useState<File | null>(null);
    const [message,setMessage] = useState('');
    const [query,setQuery] = useState('');
    const [result,setResult] = useState<{ content: string; similarity: number; metadata: string }[]>([]);
    const [searching,setSearching] = useState(false);

    const handleFileChange = (e:React.ChangeEvent<HTMLInputElement>) => {
        if(e.target.files && e.target.files.length > 0){
            setFile(e.target.files[0]);
        }
    };
    const handleUpload = async () => {
        if(!file){
            setMessage("请先选择文件")
            return
        }
        const formData = new FormData();
        formData.append('file',file);
        
        try{
            const res =await fetch('/upload',{
                method:'POST',
                body:formData
            });
            setMessage(res.ok?"上传成功":"上传失败")
        }catch{
            console.error("上传失败")
            setMessage("上传失败")
        }
    }
    const handleSearch = async ()=>{
        if(!query.trim()) return;
        setSearching(true);
        try{
            const res = await fetch('/query',{
                method:'POST',
                body:JSON.stringify({query})
            })
            const data = await res.json();
            setResult(data.data || []);
        }catch{
            console.error("查询失败")
        }finally{
            setSearching(false);
        }
    }
    return (
    <div className="max-w-xl mx-auto mt-10 space-y-6">
      {/* 上传 */}
      <div className="space-y-2">
        <input type="file" onChange={handleFileChange} />
        <button
          onClick={handleUpload}
          className="px-3 py-1 bg-blue-600 text-white rounded"
        >
          上传
        </button>
        {message && <p className="text-sm text-blue-600">{message}</p>}
      </div>

      {/* 查询 */}
      <div className="flex gap-2">
        <input
          className="flex-1 border px-2 py-1 rounded"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索知识库..."
        />
        <button
          onClick={handleSearch}
          disabled={searching}
          className="px-3 py-1 bg-green-600 text-white rounded disabled:opacity-50"
        >
          {searching ? '搜索中...' : '搜索'}
        </button>
      </div>

      {/* 结果 */}
      <div className="space-y-2 text-sm">
        {result.map((item, i) => (
          <div key={i} className="border rounded p-2">
            <div>{item.content}</div>
            <div className="text-gray-400 text-xs">
              {(item.similarity * 100).toFixed(1)}% ·{' '}
              {JSON.parse(item.metadata).source}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}