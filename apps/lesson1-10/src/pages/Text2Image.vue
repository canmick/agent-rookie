<script setup lang="ts">
import { ref } from 'vue';

const prompt = ref('A lovely rabbit');
const imgUrl = ref('');
const progress = ref('0%');

const generateImage = async () => {
 const endpoint = `https://ark.cn-beijing.volces.com/api/v3/images/generations`;
 const modelName = 'doubao-seedream-4-0-250828';
 const payload = {
  model: modelName,
  prompt: prompt.value,
    "size": "2K",
    // "output_format":"png",
    "watermark": false
 };

 const headers = {
    'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_ARK_API_KEY}`
  };

  try {
    
    imgUrl.value = 'https://res.bearbobo.com/resource/upload/a3IZyOsZ/loading-giaz5ycpd7j.gif';
      const res = await fetch(endpoint, {
        headers,
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()).data;
      imgUrl.value = data[0]?.url
  } catch (error) {
    console.error('Error generating image:', error);
    imgUrl.value = '';
  }
};
</script>

<template>
  <div class="container">
    <div>
      <label>Prompt </label>
      <button @click="generateImage">Generate</button>
      <textarea class="input" type="text" v-model="prompt" />
    </div>
    <div class="progress">
      <div :style="{width: progress}"></div>
    </div>
    <div class="output">
      <img :src="imgUrl" />
    </div>
  </div>
</template>

<style scoped>
.input {
  width: 100%;
  height: 2rem;
  font-size: 1rem;
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 0.5rem;
}
.progress {
  width: 100%;
  height: 0.1rem;
  margin: .4rem 0;
  background: #ccc;
}
.progress > div {
  background: #c00;
  height: 100%;
}
.container {
  display: flex;
  flex-direction: column;
  align-items: start;
  justify-content: start;
  height: 100vh;
}
.output {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  border: 1px solid #ccc;
}
.output > img {
  width: 100%;
}
</style>