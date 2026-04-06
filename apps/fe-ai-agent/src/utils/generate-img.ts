export const generateImage = async (prompt: string) => {
    const endpoint = `https://ark.cn-beijing.volces.com/api/v3/images/generations`;
    const modelName = 'doubao-seedream-4-0-250828';
    const payload = {
        model: modelName,
        prompt: prompt,
        "size": "2K",
        // "output_format":"png",
        "watermark": false
    };

    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_ARK_API_KEY}`
    };

    try {
        const res = await fetch(endpoint, {
            headers,
            method: 'POST',
            body: JSON.stringify(payload),
        });
        const data = (await res.json()).data;
        const url = data[0]?.url
        if (url) {
            return {
                url,
                err: ''
            }

        }
        throw new Error('生成图片失败')
    } catch (error) {
        console.error('Error generating image:', error);
        return {
            url: '',
            err: '生成图片失败'
        }
    }
};