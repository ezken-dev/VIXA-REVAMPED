// node lib/mail.test.mjs
import assert from 'node:assert/strict';
import { contact } from './mail.ts';
const ok = { name: 'Ana <b>', email: 'ana@example.com', reason: 'A website', message: 'Hello\n<script>x</script>' }, sent = [];
const go = async (body, send = async (_, m) => void sent.push(m)) => { const r = await contact(new Request('http://x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), send); return [r.status, await r.json()]; };
assert.equal((await go(ok))[0], 200); assert.equal(sent[0].reply_to, 'ana@example.com'); assert.ok(!/<script>|Ana <b>/.test(sent[0].html)); assert.ok(sent[0].text.includes('<script>x</script>'));
for (const bad of ['nope', 'null', { ...ok, name: '' }, { ...ok, message: ' ' }, { ...ok, email: 'ana' }, { ...ok, email: 'a@b.co, c@d.co' }]) assert.equal((await go(bad))[0], 400);
assert.equal((await go({ ...ok, name: 'A\r\nBcc: x@y.zz' }))[0], 200); assert.ok(!/[\r\n]/.test(sent[1].subject));
assert.equal((await go({ ...ok, website: 'spam' }))[0], 200); assert.equal(sent.length, 2, 'bots are dropped');
const say = console.error; console.error = () => {}; assert.equal((await go(ok, async () => { throw new Error('down'); }))[0], 502); console.error = say;
console.log('mail ok');
