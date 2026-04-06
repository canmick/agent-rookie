import * as dotenv from 'dotenv'
import express from 'express';
import { JSONParser } from '../src/utils/json-parser.ts';
import { search } from '../src/utils/serper.search.ts';
import { generateImage } from '../src/utils/generate-img.ts';
import { pipeline } from 'node:stream/promises';
import { type ChatConfig, Ling } from '@bearbobo/ling';
import { ChildScienceAssistantMakeQuestionPrompt, ChildScienceAssistantQuickAnswerPrompt, ChildScienceAssistantOutlinePrompt, ChildScienceAssistantSubtopicPrompt, ChildScienceAssistantArticlePrompt } from '../src/utils/prompt.ts';
import bodyParser from 'body-parser';

dotenv.config({
  path: ['.env.local', '.env']
})

const apiKey = process.env.VITE_DEEPSEEK_API_KEY;
const endpoint = 'https://api.deepseek.com/v1/chat/completions';
const llmConfig = {
  model_name: 'deepseek-chat',
  api_key: apiKey,
  endpoint,
  sse: true,
}

const app = express();
const port = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(bodyParser.json());


// SSE 端点
app.get('/stream', async (req, res) => {
  // 设置响应头部
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // 发送初始响应头

  try {
    // 发送 OpenAI 请求
    const response = await fetch(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',

        },
        body: JSON.stringify({
          model: 'deepseek-chat', // 选择你使用的模型
          messages: [{ role: 'user', content: req.query.question }],
          stream: true, // 开启流式响应
        })
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch from OpenAI');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let done = false;
    let buffer = '';

    // 读取流数据并转发到客户端
    while (!done) {
      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      const chunkValue = buffer + decoder.decode(value, { stream: true });
      buffer = '';

      // 按行分割数据，每行以 "data: " 开头，并传递给客户端
      const lines = chunkValue.split('\n').filter(line => line.trim() && line.startsWith('data: '));
      for (const line of lines) {
        const incoming = line.slice(6);
        if (incoming === '[DONE]') {
          done = true;
          break;
        }
        try {
          const data = JSON.parse(incoming);
          const delta = data.choices[0].delta.content;
          if (delta) res.write(`data: ${delta}\n\n`); // 发送数据到客户端
        } catch (ex) {
          buffer += `data: ${incoming}`;
        }
      }
    }

    res.write('event: end\n'); // 发送结束事件
    res.write('data: [DONE]\n\n'); // 通知客户端数据流结束
    res.end(); // 关闭连接

  } catch (error) {
    console.error('Error fetching from OpenAI:', error);
    res.write('data: Error fetching from OpenAI\n\n');
    res.end();
  }
});


const systemPrompt = `
你是一位亲子英语启蒙老师，负责设计家庭英语亲子英语例句。
根据用户输入的主题，生成不少于10句英文例句。

输出以下JSON格式内容：
{
  "example_sentences": [
    {
      "english": "example sentence",
      "chinese": "例句的中文翻译"
    },
    ...
  ]
}
`;

app.get('/json-stream', async (req, res) => {
  // 设置响应头部
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // 发送初始响应头

  try {
    // 发送 OpenAI 请求
    const response = await fetch(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',

        },
        body: JSON.stringify({
          model: 'deepseek-chat', // 选择你使用的模型
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: req.query.question }
          ],
          response_format: { type: "json_object" },
          stream: true, // 开启流式响应
        })
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch from OpenAI');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const jsonParser = new JSONParser({
      autoFix: true,
      onError: (error) => {
        console.error('JSON Parser Error:', error);
      }
    });

    const audioPromises = [];

    jsonParser.on('data', (data) => {
      if (data.uri) res.write(`data: ${JSON.stringify(data)}\n\n`); // 发送数据到客户端
    });
    jsonParser.on('string-resolve', ({ uri, delta }) => {
      console.log('string-resolve', uri, delta);
      // if (uri.includes('english')) {
      //     const task = generateAudio(delta);
      //     audioPromises.push(task);
      //     task.then((base64data) => {
      //         const audioUri = uri.replace('english', 'audio');
      //         res.write(`data: ${JSON.stringify({ uri: audioUri, delta: base64data })}\n\n`)
      //     });
      // }
    });

    let done = false;
    let buffer = '';

    // 读取流数据并转发到客户端
    while (!done) {
      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      const chunkValue = buffer + decoder.decode(value, { stream: true });
      buffer = '';

      // 按行分割数据，每行以 "data: " 开头，并传递给客户端
      const lines = chunkValue.split('\n').filter(line => line.trim() && line.startsWith('data: '));
      for (const line of lines) {
        const incoming = line.slice(6);
        if (incoming === '[DONE]') {
          done = true;
          break;
        }
        try {
          const data = JSON.parse(incoming);
          const delta = data.choices[0].delta.content;
          // if (delta) res.write(`data: ${delta}\n\n`); // 发送数据到客户端
          jsonParser.trace(delta);
        } catch (ex) {
          buffer += `data: ${incoming}`;
        }
      }
    }

    res.write('event: end\n'); // 发送结束事件
    res.write('data: [DONE]\n\n'); // 通知客户端数据流结束
    res.end(); // 关闭连接

  } catch (error) {
    console.error('Error fetching from OpenAI:', error);
    res.write('data: Error fetching from OpenAI\n\n');
    res.end();
  }
});

app.get('/make-question', async (req, res) => {
  const question = req.query.question as string;

  // ------- The work flow start --------
  const ling = new Ling(llmConfig);
  const bot = ling.createBot();
  bot.addPrompt(ChildScienceAssistantMakeQuestionPrompt);
  bot.chat(question);

  ling.close();

  // setting below headers for Streaming the data
  res.writeHead(200, {
    'Content-Type': "text/event-stream",
    'Cache-Control': "no-cache",
    'Connection': "keep-alive"
  });

  pipeline((ling.stream as any), res);
});

app.get('/rag-generate', async (req, res) => {
  const userConfig = {
    gender: 'female',
    age: '6',
  };
  const question = req.query.question as string;
  const query = req.query.query as string;
  let searchResults = '';
  if (query) {
    const queries = query.split(';');
    const promises = queries.map((query) => search(query));

    searchResults = JSON.stringify(await Promise.all(promises));

  }
  // ------- The work flow start --------
  const ling = new Ling(llmConfig);
  const qaBot = ling.createBot('quick-answer', {}, {
    response_format: { type: 'text' }
  });
  qaBot.addPrompt(ChildScienceAssistantQuickAnswerPrompt, {
    gender: 'female',
    age: '6',
  });

  const outlineBot = ling.createBot('outline');
  outlineBot.addPrompt(ChildScienceAssistantOutlinePrompt, userConfig);

  outlineBot.addFilter('image_prompt');
  outlineBot.addListener('string-response', ({ uri, delta }) => {
    ling.handleTask(async () => {
      if (uri.includes('image_prompt')) {
        // generate image
        const { url } = await generateImage(`A full-size picture suitable as a cover for children's picture books that depicts ${delta}. DO NOT use any text or symbols.`);
        ling.sendEvent({ uri: 'cover_image', delta: url });
      }
    });
  });
  outlineBot.addListener('inference-done', (content) => {
    const outline = JSON.parse(content);
    delete outline.image_prompt;

    const bot = ling.createBot();
    bot.addPrompt(ChildScienceAssistantSubtopicPrompt, userConfig);
    bot.addFilter(/\/subtopics\//);

    bot.chat(JSON.stringify(outline));

    // 文章生成
    bot.addListener('inference-done', (content) => {
      const { topics } = JSON.parse(content);
      for (let i = 0; i < topics.length; i++) {
        const topic = topics[i];

        const bot = ling.createBot(`topics/${i}`);
        bot.addPrompt(ChildScienceAssistantArticlePrompt, userConfig);
        bot.addFilter({
          article_paragraph: true,
          image_prompt: true,
        });

        bot.addListener('inference-done', (content) => {
          console.log(JSON.parse(content));
        });
        bot.chat(JSON.stringify(topic));
      }
    });
  });

  if (searchResults) {
    qaBot.addPrompt(`参考资料:\n${searchResults}`)
    outlineBot.addPrompt(`参考资料:\n${searchResults}`)
  }



  qaBot.chat(question);
  outlineBot.chat(question);

  ling.close();

  // setting below headers for Streaming the data
  res.writeHead(200, {
    'Content-Type': "text/event-stream",
    'Cache-Control': "no-cache",
    'Connection': "keep-alive"
  });

  pipeline((ling.stream as any), res);
});

app.post('/gen-image', async (req, res) => {
  const { prompt } = req.body;

  const { url } = await generateImage(prompt);

  res.json({
    url
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});