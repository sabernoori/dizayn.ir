import React from "react";
import {useEditor, EditorContent} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import Highlight from "@tiptap/extension-highlight";
import { TextStyleKit } from "@tiptap/extension-text-style";

export default function Editor({initial, onChange, upload}) {
  const editor = useEditor({
    content:initial || "",
    extensions:[StarterKit.configure({link:{openOnClick:false}}), Image, TableKit, Highlight, TextStyleKit,
      TextAlign.configure({types:["heading","paragraph"]})],
    onUpdate:({editor})=>onChange(editor.isEmpty?"":editor.getHTML())
  });
  if (!editor) return null;
  const execute = (command,...args)=>editor.chain().focus()[command](...args).run();
  const commands = [
    ["واگرد","undo"],["بازگردانی","redo"],["پاراگراف","setParagraph"],
    ...[2,3,4].map(level=>["H"+level,"toggleHeading",{level}]),
    ["پررنگ","toggleBold"],["مورب","toggleItalic"],["زیرخط","toggleUnderline"],["خط‌خورده","toggleStrike"],
    ["برجسته","toggleHighlight"],["نقل قول","toggleBlockquote"],["کد","toggleCodeBlock"],
    ["فهرست","toggleBulletList"],["شماره‌دار","toggleOrderedList"],["جداکننده","setHorizontalRule"],
    ["راست","setTextAlign","right"],["وسط","setTextAlign","center"],["چپ","setTextAlign","left"],["تراز","setTextAlign","justify"],
    ["جدول","insertTable",{rows:3,cols:3}],["+ سطر","addRowAfter"],["+ ستون","addColumnAfter"],
    ["حذف سطر","deleteRow"],["حذف ستون","deleteColumn"],["حذف جدول","deleteTable"],["پاک کردن قالب","unsetAllMarks"]
  ];
  function link(){
    const href=prompt("آدرس لینک",editor.getAttributes("link").href || "https://");
    if(href===null) return;
    if(!href) return execute("unsetLink");
    if(/^https?:\/\//i.test(href)) editor.chain().focus().extendMarkRange("link").setLink({href}).run();
  }
  return <div className="rich">
    <div className="bar">
      {commands.map(([label,cmd,...args])=><button type="button" key={label} onClick={()=>execute(cmd,...args)}>{label}</button>)}
      <button type="button" onClick={link}>لینک</button>
      <button type="button" onClick={()=>execute("unsetLink")}>حذف لینک</button>
      <input type="color" aria-label="رنگ متن" onChange={e=>execute("setColor",e.target.value)}/>
      <label>تصویر<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
        const src=await upload(e.target.files[0]);
        if(src) execute("setImage",{src,alt:prompt("متن جایگزین تصویر")||""});
      }}/></label>
    </div>
    <EditorContent editor={editor}/>
  </div>
}
