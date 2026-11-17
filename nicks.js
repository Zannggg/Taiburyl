/* Ники детей: только из этого списка (правило «никаких персональных данных детей»). Тот же список — NICKS в
   functions/_lib/validate.js (проверяет tests/nicks.test.js). Если ник уже занят в семье или группе, добавляется номер: «Барыс 2». */
window.TB_NICKS=['Тұлпар','Қыран','Сұңқар','Бүркіт','Барыс','Арлан','Бөрі','Түлкі','Құлан','Арқар','Елік','Аққу','Тарлан','Жұлдыз','Шолпан','Темірқазық','Алтай','Ертіс','Самал','Боран'];
window.TB_NICK_NEXT=function(base,taken){const t=new Set(taken||[]);if(!t.has(base))return base;for(let i=2;i<100;i++){const n=base+' '+i;if(!t.has(n))return n;}return base;};
