'use client';

import { useState } from 'react';
import {
  Sparkles,
  Sliders,
  Film,
  Volume2,
  Monitor,
  Layers,
  Send,
  Wand2,
  Bot,
  User,
  Palette,
  Target,
  Music,
  CheckCircle2,
  Settings2,
  ChevronDown,
  ChevronUp,
  Globe,
  Tv
} from 'lucide-react';
import { useStudio } from '@/lib/studio-store';
import { LiveJobPanel } from '@/components/studio-ui/live-job-panel';

interface FormProps {
  modeId: string;
  title: string;
  subtitle: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestedParams?: Record<string, any>;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-extrabold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export function StandardFormGenerator({ modeId, title, subtitle }: FormProps) {
  const { startTask, startVideoJob, setIsDrawerOpen } = useStudio();
  const [prompt, setPrompt] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'ai',
      text: `Welcome to **${title}**! Describe your video idea or ask me to configure optimal parameters for your target audience, tone, or aspect ratio.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Full unlocked parameters based on backend schemas (shared/video-schema.ts)
  const [videoType, setVideoType] = useState<string>(
    modeId === 'ugc'
      ? 'UGC'
      : modeId === 'luma'
      ? 'Luma'
      : modeId === 'vox-video'
      ? 'VoxVideo'
      : modeId === 'zack-d'
      ? 'ZackDVideo'
      : modeId === 'comic-drama'
      ? 'ComicDramaVideo'
      : modeId === 'stickman-explainer'
      ? 'StickmanExplainerVideo'
      : modeId === 'whiteboard'
      ? 'WhiteboardVideo'
      : modeId === 'microdrama'
      ? 'MicroDrama'
      : modeId === 'agentic-video'
      ? 'AgenticVideoGenerator'
      : modeId === 'motion-graphics'
      ? 'MotionGraphics'
      : modeId === 'ai-storyboard'
      ? 'AIStoryboardVideo'
      : modeId === 'stock-video'
      ? 'StockVideo'
      : modeId === 'stock-image'
      ? 'StockImage'
      : modeId === 'typography-slideshow'
      ? 'Explainer'
      : 'Explainer'
  );
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('1080p');
  const [duration, setDuration] = useState(30);
  const [fps, setFps] = useState(30);
  const [voice, setVoice] = useState('EXAVITQu4vr4xnSDxMaL'); // Bella (ElevenLabs)

  // API Advanced Drawer State
  const [voxTheme, setVoxTheme] = useState<string>('american-retro');
  const [voxArc, setVoxArc] = useState<string>('hook_payoff');
  const [zackDBeats, setZackDBeats] = useState<number>(4);
  const [comicShots, setComicShots] = useState<number>(6);
  const [comicArtStyle, setComicArtStyle] = useState<string>('auto');
  const [stickmanScenes, setStickmanScenes] = useState<number>(5);
  const [stickmanAnimation, setStickmanAnimation] = useState<string>('slideshow');
  const [whiteboardScenes, setWhiteboardScenes] = useState<number>(5);
  const [whiteboardAnimationStyle, setWhiteboardAnimationStyle] = useState<string>('slideshow');
  const [agenticPlatform, setAgenticPlatform] = useState<string>('youtube');
  const [lumaUseCase, setLumaUseCase] = useState<string>('text_to_video');
  const [brandColor, setBrandColor] = useState('#0088ff');
  const [topic, setTopic] = useState('Interesting Facts');
  const [microDramaIdea, setMicroDramaIdea] = useState('');
  const [microDramaRequirement, setMicroDramaRequirement] = useState('');
  
  const [animation, setAnimation] = useState('fadeIn');
  const [tone, setTone] = useState('professional');
  const [language, setLanguage] = useState('English');
  const [targetAudience, setTargetAudience] = useState('');
  const [callToAction, setCallToAction] = useState('');

  // Brand Palette
  const [primaryColor, setPrimaryColor] = useState('#0088ff');
  const [secondaryColor, setSecondaryColor] = useState('#ffb800');
  const [textColor, setTextColor] = useState('#ffffff');

  // Feature Toggles
  const [lipSync, setLipSync] = useState(true);
  const [multiScene, setMultiScene] = useState(true);
  const [generateAudio, setGenerateAudio] = useState(true);

  // UI Drawer Collapsibles
  const [showAdvanced, setShowAdvanced] = useState(false);

  const voiceOptions = [
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Soft & Warm Female)' },
    { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (Engaging Male)' },
    { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold (Authoritative Crisp)' },
    { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (Deep Documentary)' },
    { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (Warm British)' },
    { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (Trendy Bright)' },
  ];

  const handleSendPrompt = (userText: string) => {
    if (!userText.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `user_${Date.now()}`,
        sender: 'user',
        text: userText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    setTimeout(() => {
      let reply = `Understood! I'll build a script for **${videoType}** with **${aspectRatio}** layout.`;

      if (userText.toLowerCase().includes('portrait') || userText.toLowerCase().includes('reel')) {
        setAspectRatio('9:16');
        reply += ' Configured aspect ratio to **9:16 Portrait**.';
      }
      if (userText.toLowerCase().includes('retro') || userText.toLowerCase().includes('vox')) {
        setVoxTheme('AmericanRetro');
      }
      
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          sender: 'ai',
          text: reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 600);
  };

  const handleLaunchTask = () => {
    const finalPrompt = prompt || messages[messages.length - 1]?.text || title;

    if (modeId === 'microdrama') {
      startVideoJob({
        videoType: 'MicroDrama',
        idea: microDramaIdea || finalPrompt,
        requirement: microDramaRequirement,
        aspectRatio,
      });
    } else if (modeId === 'agentic-video') {
      startVideoJob({
        videoType: 'AgenticVideoGenerator',
        title: title || 'AI Video Campaign',
        brief: finalPrompt,
        targetAudience: targetAudience || 'General audience',
        platform: agenticPlatform,
        aspectRatio,
        voice,
      });
    } else if (modeId === 'vox-video') {
      startVideoJob({
        videoType: 'VoxVideo',
        prompt: finalPrompt,
        theme: voxTheme,
        arc: voxArc,
        aspectRatio,
        voice,
      });
    } else if (modeId === 'zack-d') {
        startVideoJob({
          videoType: 'ZackDVideo',
          prompt: finalPrompt,
          targetDurationSeconds: duration,
          sceneCount: zackDBeats,
          tone,
          aspectRatio,
          voice,
        });
    } else if (modeId === 'comic-drama') {
        startVideoJob({
          videoType: 'ComicDramaVideo',
          prompt: finalPrompt,
          targetDurationSeconds: duration,
          sceneCount: comicShots,
          artStyle: comicArtStyle,
          tone,
          aspectRatio,
          voice,
        });
    } else if (modeId === 'stickman-explainer') {
        startVideoJob({
          videoType: 'StickmanExplainerVideo',
          prompt: finalPrompt,
          targetDurationSeconds: duration,
          sceneCount: stickmanScenes,
          animation: stickmanAnimation,
          tone,
          aspectRatio,
          voice,
        });
    } else if (modeId === 'whiteboard') {
        startVideoJob({
          videoType: 'WhiteboardVideo',
          prompt: finalPrompt,
          targetDurationSeconds: duration,
          sceneCount: whiteboardScenes,
          animationStyle: whiteboardAnimationStyle,
          tone,
          language,
          aspectRatio,
          voice,
          generateAudio,
          music: true,
        });
      } else {
      startVideoJob({
        prompt: finalPrompt,
        videoType: videoType as any,
        topic,
        aspectRatio,
        durationSec: duration,
        voice,
        style: { primaryColor, secondaryColor, textColor },
      });
    }

    setIsDrawerOpen(true);
  };

  return (
    <div className="min-h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-7rem)] flex flex-col lg:flex-row gap-5 overflow-hidden">
      {/* Left Column: Interactive Chat Interface & Prompt Builder */}
      <div className="flex-1 min-w-0 flex flex-col bg-card border border-border rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 px-5 border-b border-border flex items-center justify-between gap-3 bg-panel">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-primary/15 text-primary shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-semibold text-foreground text-sm truncate">{title}</h1>
              <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-raised text-primary border border-border text-[11px] font-mono shrink-0">
            {videoType}
          </span>
        </div>

        {/* Sub-variant Selector Pill Bar for Typography & Slideshow Studio */}
        {modeId === 'typography-slideshow' && (
          <div className="px-5 py-2.5 bg-panel border-b border-border flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground mr-1 shrink-0">Sub-Variant:</span>
            {[
              { id: 'Explainer', name: 'Explainer (Step Numbers)' },
              { id: 'SocialMedia', name: 'Social Media (Reels & Quotes)' },
              { id: 'General', name: 'General (Clean Slides)' },
              { id: 'TextAnimation', name: 'Text Highlight Animation' },
            ].map((variant) => (
              <button
                key={variant.id}
                onClick={() => setVideoType(variant.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  videoType === variant.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card hover:bg-raised text-muted-foreground hover:text-foreground border border-border'
                }`}
              >
                {variant.name}
              </button>
            ))}
          </div>
        )}

        {/* Chat History Stream */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  msg.sender === 'user'
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-panel text-primary border border-border'
                }`}
              >
                {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-lg p-3.5 rounded-xl text-xs space-y-1 ${
                  msg.sender === 'user'
                    ? 'bg-primary/15 border border-primary/30 text-foreground'
                    : 'bg-panel border border-border text-foreground/90'
                }`}
              >
                <p className="leading-relaxed">{renderFormattedText(msg.text)}</p>
                <span suppressHydrationWarning className="text-[10px] text-muted-foreground block text-right font-mono">{msg.timestamp}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Chat Input & Launch Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (chatInput.trim()) {
              handleSendPrompt(chatInput);
              setChatInput('');
            }
          }}
          className="p-4 border-t border-border bg-panel space-y-3"
        >
          <div className="relative">
            <textarea
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              rows={2}
              placeholder="Describe your video script, ask AI to refine concept, or type prompt..."
              className="w-full p-3 pl-3.5 pr-14 rounded-xl bg-card border border-input text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30"
            />
            <div className="absolute right-2.5 bottom-2.5 flex items-center gap-2">
              <button
                type="submit"
                className="p-2 rounded-lg bg-raised text-primary hover:bg-primary/15 transition-colors"
                title="Send Message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLaunchTask}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch Render Job</span>
          </button>
        </form>
      </div>

      {/* Right Column: Settings & Live Jobs */}
      <div className="w-full lg:w-[360px] shrink-0 bg-card border border-border rounded-2xl p-5 space-y-5 overflow-y-auto">
        <LiveJobPanel modeId={modeId} />

        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
            <Sliders className="w-4 h-4 text-primary" />
            <span>Parameters</span>
          </div>
          <span className="text-[10px] font-mono text-muted-foreground bg-panel px-2 py-0.5 rounded border border-border">
            {videoType}
          </span>
        </div>

        {/* Pipeline Engine Status Badge */}
        <div className="p-3 rounded-xl bg-panel border border-border space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-primary" />
            <span>Pipeline Engine</span>
          </label>
          <div className="font-mono text-xs font-medium text-foreground">
            {videoType === 'StockVideo'
              ? 'Pexels API + Deepgram Voiceover'
              : videoType === 'StockImage'
              ? 'Pixabay API + Animated Ken Burns Motion'
              : videoType === 'AIStoryboardVideo'
              ? 'GPT-4o Script + gpt-image-2 Shots'
              : videoType === 'MicroDrama'
              ? 'Agentic Screenwriter + Seedance I2V'
              : videoType === 'VoxVideo'
              ? 'Vox Beatmap + Seedream Poster Collages'
              : videoType === 'ZackDVideo'
                ? 'Curiosity-Loop Script + Character Sheets + Seedance I2V'
                : videoType === 'ComicDramaVideo'
                ? 'Story Plan + 4-View Sheets + First/Last Frame Interpolation'
                : videoType === 'StickmanExplainerVideo'
                ? 'Hook Storyboard + Stickman Ref-Locked Scenes + Ken Burns / I2V'
                : videoType === 'MotionGraphics'
              ? 'Dynamic 3D Remotion Charts & Infographics'
              : videoType === 'Explainer'
              ? 'Explainer Slide Layout (Step Numbers)'
              : videoType === 'SocialMedia'
              ? 'Social Media Reel (Quotes & Captions)'
              : videoType === 'General'
              ? 'General Clean Slide Layout'
              : videoType === 'TextAnimation'
              ? 'Text Kinetic Active Word Highlight'
              : videoType}
          </div>
        </div>

        {/* Aspect Ratio & Resolution */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Aspect Ratio</span>
            </label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-cyan-500"
            >
              <option value="16:9">16:9 Landscape</option>
              <option value="9:16">9:16 Portrait</option>
              <option value="1:1">1:1 Square</option>
              <option value="21:9">21:9 UltraWide</option>
              <option value="4:3">4:3 Classic</option>
              <option value="3:4">3:4 Vertical</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Resolution</span>
            </label>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-cyan-500"
            >
              <option value="720p">720p HD</option>
              <option value="1080p">1080p Full HD</option>
              <option value="2k">2K Quad HD</option>
              <option value="4k">4K Ultra HD</option>
            </select>
          </div>
        </div>

        {/* Duration & FPS Sliders */}
        <div className="space-y-3 pt-2 border-t border-border">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Duration (Seconds)</span>
              <span className="text-cyan-400 font-mono font-bold">{duration}s</span>
            </div>
            <input
              type="range"
              min="5"
              max="120"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[11px] text-muted-foreground">Framerate (FPS)</label>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground"
              >
                <option value={30}>30 FPS</option>
                <option value={60}>60 FPS</option>
                <option value={24}>24 FPS</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-muted-foreground">Animation Style</label>
              <select
                value={animation}
                onChange={(e) => setAnimation(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground"
              >
                <option value="fadeIn">Fade In</option>
                <option value="slideUp">Slide Up</option>
                <option value="bounce">Bounce</option>
                <option value="typewriter">Typewriter</option>
                <option value="scale">Scale</option>
              </select>
            </div>
          </div>
        </div>

        {/* Voiceover Engine Selection */}
        <div className="space-y-1.5 pt-2 border-t border-border">
          <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Voiceover Engine (ElevenLabs)</span>
          </label>
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground"
          >
            {voiceOptions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        {/* Brand Palette Colors */}
        <div className="space-y-2 pt-2 border-t border-border">
          <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Brand Colors</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="text-[10px] text-muted-foreground block mb-1">Primary</span>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-full h-8 rounded bg-background cursor-pointer border border-border"
              />
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground block mb-1">Accent</span>
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-full h-8 rounded bg-background cursor-pointer border border-border"
              />
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground block mb-1">Text</span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-full h-8 rounded bg-background cursor-pointer border border-border"
              />
            </div>
          </div>
        </div>

        {/* Collapsible Advanced Parameters */}
        <div className="pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground py-1"
          >
            <div className="flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Advanced Pipeline Settings</span>
            </div>
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAdvanced && (
            <div className="space-y-3 pt-3">
              {/* Vox Controls */}
              {videoType === 'VoxVideo' && (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted-foreground">Vox Aesthetic Theme</label>
                    <select
                      value={voxTheme}
                      onChange={(e) => setVoxTheme(e.target.value as any)}
                      className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                    >
                      <option value="swiss-modern">Swiss Modern (Clean Grid)</option>
                      <option value="american-retro">American Retro (Pop Vintage)</option>
                      <option value="punk-zine">Punk Zine (Grungy Collage)</option>
                      <option value="chinese-ink">Chinese Ink (Traditional Calligraphy)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-muted-foreground">Story Arc Structure</label>
                    <select
                      value={voxArc}
                      onChange={(e) => setVoxArc(e.target.value as any)}
                      className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                    >
                      <option value="hook_payoff">Hook &amp; Payoff</option>
                      <option value="pas">PAS (Problem-Agitate-Solve)</option>
                      <option value="bab">BAB (Before-After-Bridge)</option>
                      <option value="how_it_works">How It Works Step-by-Step</option>
                      <option value="timeline">Historical Chronological Timeline</option>
                      <option value="man_in_hole">Man in Hole Recovery</option>
                    </select>
                  </div>
                </>
              )}

              {/* ZackD Controls */}
              {videoType === 'ZackDVideo' && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted-foreground">Curiosity-Loop Beats (2 shots each)</label>
                    <select
                      value={zackDBeats}
                      onChange={(e) => setZackDBeats(Number(e.target.value))}
                      className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                    >
                      {[3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>{n} beats (~{n * 6}s)</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Comic Drama Controls */}
                {videoType === 'ComicDramaVideo' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Art Style</label>
                      <select
                        value={comicArtStyle}
                        onChange={(e) => setComicArtStyle(e.target.value)}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        <option value="auto">Auto-detect from story</option>
                        <option value="anime">Anime</option>
                        <option value="manga">Manga (B&amp;W)</option>
                        <option value="comic_book">Comic Book</option>
                        <option value="3d_pixar">3D Animated</option>
                        <option value="realistic_cinematic">Realistic Cinematic</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Storyboard Shots (keyframe pairs)</label>
                      <select
                        value={comicShots}
                        onChange={(e) => setComicShots(Number(e.target.value))}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        {[3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>{n} shots (~{n * 5}s)</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Stickman Explainer Controls */}
                {videoType === 'StickmanExplainerVideo' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Animation Style</label>
                      <select
                        value={stickmanAnimation}
                        onChange={(e) => setStickmanAnimation(e.target.value)}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        <option value="slideshow">Slideshow — Ken Burns zoom (near-free)</option>
                        <option value="animated">Animated — AI motion clips per scene</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Scenes</label>
                      <select
                        value={stickmanScenes}
                        onChange={(e) => setStickmanScenes(Number(e.target.value))}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        {[3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>{n} scenes (~{n * 7}s)</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Whiteboard Animation Controls */}
                {videoType === 'WhiteboardVideo' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Animation Style</label>
                      <select
                        value={whiteboardAnimationStyle}
                        onChange={(e) => setWhiteboardAnimationStyle(e.target.value)}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        <option value="slideshow">Slideshow — Ken Burns zoom (near-free)</option>
                        <option value="animated">Animated — I2V clips + optional SAM3 segmentation</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground">Scenes</label>
                      <select
                        value={whiteboardScenes}
                        onChange={(e) => setWhiteboardScenes(Number(e.target.value))}
                        className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                      >
                        {[3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>{n} scenes (~{n * 7}s)</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

              {/* Tone & Audience */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground">Content Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                >
                  <option value="professional">Professional</option>
                  <option value="cinematic">Cinematic</option>
                  <option value="energetic">Energetic & Hype</option>
                  <option value="dramatic">Dramatic</option>
                  <option value="casual">Casual & Conversational</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground">Target Audience</label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g. Gen-Z Tech Founders"
                  className="w-full p-2 rounded-lg bg-background border border-border text-xs text-foreground"
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-2">
                <label className="flex items-center justify-between text-xs text-foreground/80">
                  <span>WaveSpeed Lip-Sync</span>
                  <input
                    type="checkbox"
                    checked={lipSync}
                    onChange={(e) => setLipSync(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-foreground/80">
                  <span>Multi-Scene Auto Breakdown</span>
                  <input
                    type="checkbox"
                    checked={multiScene}
                    onChange={(e) => setMultiScene(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-foreground/80">
                  <span>Synthesize Background Music</span>
                  <input
                    type="checkbox"
                    checked={generateAudio}
                    onChange={(e) => setGenerateAudio(e.target.checked)}
                    className="accent-cyan-500"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
