const copyPrompt = document.getElementById('copyPrompt');
    const promptSource = document.getElementById('promptText');
    const agentGuide = document.getElementById('agentGuide');
    if (promptSource && agentGuide) {
      const guide = new URL(agentGuide.href);
      if (guide.protocol === 'https:' || guide.protocol === 'http:') {
        promptSource.textContent = '请阅读 ' + guide.href + '，按里面的步骤帮我导出网易云的「我喜欢的音乐」。不上传歌单、音频或凭据。完成后请告诉我文件保存在哪里。';
      }
    }
    if (copyPrompt && promptSource) {
      copyPrompt.addEventListener('click', async () => {
        const text = promptSource.textContent.trim();
        try {
          await navigator.clipboard.writeText(text);
          copyPrompt.textContent = '已复制';
          setTimeout(() => { copyPrompt.textContent = '复制这段指令'; }, 1600);
        } catch (error) {
          window.prompt('复制这段文字：', text);
        }
      });
    }
