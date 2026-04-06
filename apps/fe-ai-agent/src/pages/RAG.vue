<script setup lang="ts">
import { computed, ref, type Ref } from 'vue';
import MakeQuestion from '../components/MakeQuestion.vue';
import BookCard from '../components/BookCard.vue';
import BookDetail from '../components/BookDetail.vue';
import { marked } from 'marked';
import { get, set } from 'jsonuri';

const question = ref('天空');

const rewritedQuestions: Ref<Array<string>> = ref([]);

let queries: string[][] = [];

const update = async () => {
    if (!question) return;
    quickAnswer.value = '';
    rewritedQuestions.value = [];
    coverUrl.value = '';
    description.value = '';
    topics.value = [];
    details.topics = [];

    const endpoint = '/api/make-question';
    const eventSource = new EventSource(`${endpoint}?question=${question.value}`);

    eventSource.addEventListener("message", function (e: any) {
        let { uri, delta } = JSON.parse(e.data);
        let matches = uri.match(/questions\/(\d+)\/question$/);
        if (matches) {
            const index = parseInt(matches[1]);
            rewritedQuestions.value[index] = rewritedQuestions.value[index] || '';
            rewritedQuestions.value[index] += delta;
        }

        matches = uri.match(/questions\/(\d+)\/query\/(\d+)$/);
        if (matches) {
            const index = parseInt(matches[1]);
            const queryIndex = parseInt(matches[2]);
            queries[index] = queries[index] || [];
            queries[index][queryIndex] = queries[index][queryIndex] || '';
            queries[index][queryIndex] += delta;
        }
    });
    eventSource.addEventListener('finished', () => {
        console.log('传输完成');
        eventSource.close();
    });
}

const coverUrl = ref('');
const quickAnswer = ref('');
const quickAnswerHtml = computed(() => marked(quickAnswer.value))
const description = ref('');
const details: any = { topics: [] };
const topics: Ref<any[]> = ref([]);

const questionSelected = (question: string, index: number) => {
    if (!question) return;

    const query = queries[index]?.join(';');

    quickAnswer.value = '';
    const endpoint = '/api/rag-generate';
    const eventSource = new EventSource(`${endpoint}?question=${question}&query=${query}`);

    eventSource.addEventListener("message", function (e: any) {
        let { delta, uri } = JSON.parse(e.data);

        if (uri.endsWith('quick-answer')) {
            quickAnswer.value += delta;
        }
        if (uri.endsWith('introduction')) {
            description.value += delta;
        }
        if (uri.endsWith('cover_image')) {
            coverUrl.value = delta;
        }
        if (uri.startsWith('topics')) {
            let content = get(details, uri) || '';
            set(details, uri, content + delta);
            topics.value = [...details.topics];
        }
    });
    eventSource.addEventListener('finished', () => {
        console.log('传输完成');
        eventSource.close();
    });

}

const expand = ref(false);
const showDetails = () => {
    expand.value = !expand.value;
}
</script>

<template>
    <div class="container">
        <div>
            <label>输入：</label><input class="input" v-model="question" />
            <button @click="update">提交</button>
        </div>
        <div class="output">
            <MakeQuestion :questions="rewritedQuestions" @selection="questionSelected" />
            <div v-html="quickAnswerHtml"></div>
            <BookCard :image="coverUrl" :description="description" :question="question" @expand="showDetails()" />
        </div>
        <BookDetail :image="coverUrl" :expand="expand" :introduction="description" :question="question" :topics="topics" @close="showDetails()"/>
    </div>
</template>

<style scoped>
.container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: start;
    width: 100%;
    height: 100vh;
    font-size: .85rem;
}

.input {
    width: 200px;
}

.output {
    margin-top: 30px;
    min-height: 300px;
    width: 100%;
    text-align: left;
}
</style>