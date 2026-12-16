// Minimal test-only TypeScript loader; uses the project's existing compiler.
const ts=require("typescript"),fs=require("node:fs"),path=require("node:path"),Module=require("node:module");
const root=path.resolve(__dirname,".."),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,parent,...rest){return resolve.call(this,request.startsWith("@/")?path.join(root,request.slice(2)):request,parent,...rest);};
require.extensions[".ts"]=function(module,filename){
 const source=fs.readFileSync(filename,"utf8");
 const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true,resolveJsonModule:true},fileName:filename}).outputText;
 module._compile(output,filename);
};
