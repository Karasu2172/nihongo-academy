/* N5–N1 grammar knowledge graph. Nodes are generated from verified course records;
   upper-level tracks remain clearly marked as planned until authored and reviewed. */
window.GRAMMAR_GRAPH=(()=>{
  const levels=[
    {id:'n5',name:'JLPT N5',rank:5,subtitle:'基礎句型・助詞・活用與日常表達',status:'available'},
    {id:'n4',name:'JLPT N4',rank:4,subtitle:'複合句型・推測・條件與常見活用',status:'available'},
    {id:'n3',name:'JLPT N3',rank:3,subtitle:'中級文法・語意辨析・篇章理解',status:'available'},
    {id:'n2',name:'JLPT N2',rank:2,subtitle:'高級句構・書面語・正式與抽象表達',status:'available'},
    {id:'n1',name:'JLPT N1',rank:1,subtitle:'精細語感・慣用表達・複雜論述',status:'available'}
  ];
  const orders=[
    ['n5',()=>window.DATA.order||[]],
    ['n4',()=>window.DATA.orderN4||[]],
    ['n3',()=>window.DATA.orderN3||[]],
    ['n2',()=>window.DATA.orderN2||[]],
    ['n1',()=>window.DATA.orderN1||[]]
  ];
  const nodes=[];
  orders.forEach(([level,get])=>{
    const ids=get();
    ids.forEach((id,index)=>{
      const lesson=window.DATA.lessons[id];
      if(!lesson)return;
      const title=String(lesson.title||'').split('：').slice(1).join('：')||lesson.title;
      nodes.push({
        id:'grammar-'+id,lessonId:id,level,index:index+1,title,
        fullTitle:lesson.title||title,
        goals:Array.isArray(lesson.goals)?lesson.goals:[],
        prereq:Array.isArray(lesson.prereq)?lesson.prereq:[],
        forms:Array.isArray(lesson.forms)?lesson.forms:[],
        sentences:Array.isArray(lesson.sentences)?lesson.sentences:[],
        summary:Array.isArray(lesson.summary)?lesson.summary:[],
        previous:index?ids[index-1]:null,
        next:index<ids.length-1?ids[index+1]:null,
        searchText:[title,lesson.title,...(lesson.goals||[]),...(lesson.summary||[])].join(' ').toLowerCase()
      });
    });
  });
  return {levels,nodes,counts:Object.fromEntries(levels.map(l=>[l.id,nodes.filter(n=>n.level===l.id).length]))};
})();
