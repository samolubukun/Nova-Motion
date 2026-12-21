'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import {
  Zap,
  Image as ImageIcon,
  Paperclip,
  AtSign,
  Send,
  Sparkles,
  X,
  Play,
  Sliders,
  Layers,
  Wand2,
  Trash2
} from 'lucide-react';
import { useStudio } from '@/lib/studio-store';
import { LiveJobPanel } from '@/components/studio-ui/live-job-panel';

interface MultimodalChatStudioProps {
  modeId?: string;
}

interface TagOption {
  tag: string;
  label: string;
  description: string;
}

export function MultimodalChatStudio({ modeId = 'text-to-video' }: MultimodalChatStudioProps) {
  const { startVideoJob, setIsDrawerOpen } = useStudio();
  const [prompt, setPrompt] = useState('');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [showTagMenu, setShowTagMenu] = useState(false);

  // Common controls
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [voice, setVoice] = useState('EXAVITQu4vr4xnSDxMaL'); // Bella

  // TextToVideo controls
  const [motionIntensity, setMotionIntensity] = useState(75);
  const [cameraAngle, setCameraAngle] = useState('Dynamic Zoom');

  // UGC controls
  const [ugcModel, setUgcModel] = useState('bytedance/seedance-2.0');
  const [multiScene, setMultiScene] = useState(true);
  const [lipSync, setLipSync] = useState(true);

  // Luma controls
  const [lumaUseCase, setLumaUseCase] = useState('custom');
  const [lumaExplicitOperation, setLumaExplicitOperation] = useState('image_to_video');
  const [lumaResolution, setLumaResolution] = useState('720p');
  const [lumaEditStrength, setLumaEditStrength] = useState('adhere_1');
  const [hdr, setHdr] = useState(false);

  // Agentic controls
  const [agenticPlatform, setAgenticPlatform] = useState('standard');
  const [agenticModel, setAgenticModel] = useState('seedanceStandard');
  const [targetAudience, setTargetAudience] = useState('General audience');
  const [characterDescription, setCharacterDescription] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableTags: TagOption[] = [
    { tag: '@image1', label: 'First Attached Image', description: 'Reference base image subject' },
    { tag: '@style_cyberpunk', label: 'Cyberpunk Aesthetic', description: 'Glow neon lighting & dark futuristic tones' },
    { tag: '@motion_wave', label: 'Wave Motion Preset', description: 'Fluid organic undulating camera movement' },
    { tag: '@camera_orbit', label: '360 Orbit Camera', description: 'Smooth circular camera trajectory' },
  ];

  const handleInsertTag = (tag: string) => {
    setPrompt((prev) => (prev ? `${prev} ${tag}` : tag));
    setShowTagMenu(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const url = URL.createObjectURL(files[0]);
      setAttachedImages((prev) => [...prev, url]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSendPrompt = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const activePrompt = prompt.trim() || 'Generate professional high quality video content';

    if (modeId === 'ugc') {
      startVideoJob({
        prompt: activePrompt,
        videoType: 'UGC',
        model: ugcModel,
        images: attachedImages,
        aspectRatio,
        multiScene,
        voice,
        lipSync,
      });
    } else if (modeId === 'luma') {
      startVideoJob({
        prompt: activePrompt,
        videoType: 'Luma',
        useCase: lumaUseCase,
        explicitOperation: lumaExplicitOperation,
        resolution: lumaResolution,
        editStrength: lumaExplicitOperation === 'edit' ? lumaEditStrength : undefined,
        hdr,
        referenceImages: attachedImages,
        aspectRatio,
        voice,
        generateAudio: true,
      });
    } else if (modeId === 'agentic-video') {
      startVideoJob({
        videoType: 'AgenticVideoGenerator',
        title: activePrompt.substring(0, 40),
        brief: activePrompt,
        targetAudience: targetAudience || 'General Audience',
        platform: agenticPlatform,
        videoModel: agenticModel,
        characterDescription: characterDescription || undefined,
        referenceImages: attachedImages,
        aspectRatio,
        voice,
        lipSync,
      });
    } else {
      startVideoJob({
        prompt: activePrompt,
        videoType: 'TextToVideo',
        aspectRatio,
        voice,
      });
    }

    setIsDrawerOpen(true);
    setPrompt('');
  };

  return (
    <div className="min-h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-7rem)] flex flex-col lg:flex-row gap-5 overflow-hidden">
      {/* Left Chat & Multimodal Canvas Studio */}
      <div className="flex-1 min-w-0 flex flex-col bg-card border border-border rounded-2xl overflow-hidden">
        {/* Top Header */}
        <div className="p-4 px-5 border-b border-border flex items-center justify-between gap-3 bg-panel">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-accent text-accent-foreground shrink-0">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-semibold text-foreground text-sm truncate">
                {modeId === 'ugc'
                  ? 'AI UGC Studio Engine'
                  : modeId === 'luma'
                  ? 'Luma AI Ray 3.2 Studio'
                  : 'AI Text-to-Video Engine'}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {modeId === 'ugc'
                  ? 'Upload reference avatars (@image1), pick model, and generate UGC ad scenes with lip-sync'
                  : modeId === 'luma'
                  ? 'Upload start/end keyframe guides, configure Ray 3.2 camera motion, and render'
                  : 'Attach assets, tag references (@), and generate high-motion WaveSpeed Seedance B-roll'}
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-md bg-raised text-accent-ink border border-border text-[11px] font-mono shrink-0">
            {modeId === 'ugc' ? 'UGC' : modeId === 'luma' ? 'Luma' : 'TextToVideo'}
          </span>
        </div>

        {/* Canvas Workspace & Attached Assets */}
        <div className="flex-1 p-5 overflow-y-auto space-y-6">
          {/* Asset Dropzone / Preview Strip (Only for modes that support image attachments: ugc, luma, agentic-video) */}
          {modeId !== 'text-to-video' && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Attached Media Assets ({attachedImages.length})</span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-primary hover:underline font-medium flex items-center gap-1"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Add Image</span>
                  </button>
                </div>

                <div className="flex items-center gap-4 overflow-x-auto pb-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-28 h-28 rounded-xl border border-dashed border-border hover:border-primary/50 bg-panel hover:bg-raised flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="text-[10px] font-medium">Upload Image</span>
                  </button>

                  {attachedImages.map((img, idx) => (
                    <div key={idx} className="relative w-28 h-28 rounded-xl overflow-hidden border border-border group shrink-0">
                      <Image src={img} alt="Attached asset" fill className="object-cover" />
                      <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono text-primary">
                        @image{idx + 1}
                      </div>
                      <button
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-1 right-1 p-1 rounded-md bg-black/80 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              {/* Quick Tag Pill Bar */}
              {availableTags.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">Quick Mention Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        onClick={() => handleInsertTag(t.tag)}
                        className="px-2.5 py-1 rounded-lg bg-panel hover:bg-raised border border-border text-xs font-mono text-accent-ink transition-colors"
                      >
                        {t.tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Prompt Input Form */}
        <form onSubmit={handleSendPrompt} className="p-4 border-t border-border bg-panel space-y-3">
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Describe motion trajectory, reference @image1, or add scene cues..."
              className="w-full p-3.5 rounded-xl bg-card border border-input text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 transition-colors pr-24"
            />

            <div className="absolute right-3 bottom-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTagMenu(!showTagMenu)}
                className="p-2 rounded-lg bg-raised text-accent-ink hover:bg-accent/15 transition-colors"
                title="Tag references"
              >
                <AtSign className="w-4 h-4" />
              </button>

              <button
                type="submit"
                className="p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Right API Controls & Live Jobs Panel */}
      <div className="w-full lg:w-[340px] shrink-0 bg-card border border-border rounded-2xl p-5 space-y-5 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-5">
          <LiveJobPanel modeId={modeId} />

          <div className="flex items-center gap-2 text-foreground font-semibold text-sm pb-3 border-b border-border">
            <Sliders className="w-4 h-4 text-primary" />
            <span>
              {modeId === 'ugc'
                ? 'UGC Studio Controls'
                : modeId === 'luma'
                ? 'Luma Ray 3.2 Controls'
                : modeId === 'agentic-video'
                ? 'Agentic Video Controls'
                : 'TextToVideo Controls'}
            </span>
          </div>

          {/* TextToVideo Engine Info */}
          {modeId === 'text-to-video' && (
            <div className="p-3 rounded-xl bg-panel border border-border text-xs space-y-1">
              <span className="text-muted-foreground font-medium block">AI Video Model Engine</span>
              <span className="text-primary font-medium font-mono text-xs block">ByteDance Seedance T2V (WaveSpeed)</span>
              <p className="text-[11px] text-muted-foreground pt-1">Automated prompt → script → narration → Seedance B-roll timeline.</p>
            </div>
          )}

          {/* UGC Specific Controls */}
          {modeId === 'ugc' && (
            <>
              <div className="p-3.5 rounded-2xl bg-foreground/5 border border-border text-xs space-y-1">
                <span className="text-muted-foreground font-semibold block">UGC AI Video Engine</span>
                <span className="text-amber-300 font-bold font-mono text-xs block">ByteDance Seedance I2V (WaveSpeed)</span>
                <p className="text-[11px] text-muted-foreground pt-1">Multimodal avatar & product image references with native lip-sync.</p>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-foreground/5 border border-border">
                <span className="text-xs text-foreground/80">Multi-Scene Engine</span>
                <input
                  type="checkbox"
                  checked={multiScene}
                  onChange={(e) => setMultiScene(e.target.checked)}
                  className="accent-amber-500 h-4 w-4 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-foreground/5 border border-border">
                <span className="text-xs text-foreground/80">WaveSpeed Lip-Sync</span>
                <input
                  type="checkbox"
                  checked={lipSync}
                  onChange={(e) => setLipSync(e.target.checked)}
                  className="accent-amber-500 h-4 w-4 rounded cursor-pointer"
                />
              </div>
            </>
          )}

          {/* Luma Ray 3.2 Specific Controls */}
          {modeId === 'luma' && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Ray 3.2 Use-Case Preset</label>
                <select
                  value={lumaUseCase}
                  onChange={(e) => setLumaUseCase(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="custom">Custom Pipeline</option>
                  <option value="ugc_post">UGC Social Post</option>
                  <option value="product_ad">Product Commercial Ad</option>
                  <option value="product_launch">Product Launch Keynote</option>
                  <option value="real_estate">Real Estate Showcase</option>
                  <option value="event_promo">Event Highlight Reel</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Explicit Operation</label>
                <select
                  value={lumaExplicitOperation}
                  onChange={(e) => setLumaExplicitOperation(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="image_to_video">Image-to-Video (I2V)</option>
                  <option value="edit">Video Inpainting Edit</option>
                  <option value="reframe">Canvas Motion Reframe</option>
                </select>
              </div>

              {lumaExplicitOperation === 'edit' && (
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground font-semibold">Inpainting Edit Strength</label>
                  <select
                    value={lumaEditStrength}
                    onChange={(e) => setLumaEditStrength(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                  >
                    <option value="adhere_1">Strict Adherence (1)</option>
                    <option value="adhere_2">Balanced Adherence (2)</option>
                    <option value="flex_1">Flexible Creative (1)</option>
                    <option value="reimagine_1">Full Reimagine (1)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Resolution Output</label>
                <select
                  value={lumaResolution}
                  onChange={(e) => setLumaResolution(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="540p">540p Fast</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-foreground/5 border border-border">
                <span className="text-xs text-foreground/80">HDR Color Grade</span>
                <input
                  type="checkbox"
                  checked={hdr}
                  onChange={(e) => setHdr(e.target.checked)}
                  className="accent-amber-500 h-4 w-4 rounded cursor-pointer"
                />
              </div>
            </>
          )}

          {/* Agentic Video Specific Controls */}
          {modeId === 'agentic-video' && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Campaign Platform Preset</label>
                <select
                  value={agenticPlatform}
                  onChange={(e) => setAgenticPlatform(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="standard">Standard HD Video</option>
                  <option value="youtube">YouTube Mainstream</option>
                  <option value="instagram_reels">Instagram Reels</option>
                  <option value="tiktok">TikTok Viral Short</option>
                  <option value="linkedin">LinkedIn B2B Feed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Video Generation Engine</label>
                <select
                  value={agenticModel}
                  onChange={(e) => setAgenticModel(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="seedanceStandard">Seedance Standard</option>
                  <option value="veoFastReference">Veo Fast Reference</option>
                  <option value="minimaxImage">MiniMax Image Model</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Target Audience</label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g. Gen Z tech enthusiasts"
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Character Casting Description</label>
                <input
                  type="text"
                  value={characterDescription}
                  onChange={(e) => setCharacterDescription(e.target.value)}
                  placeholder="e.g. 28yo confident tech founder"
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-foreground/5 border border-border">
                <span className="text-xs text-foreground/80">InfiniteTalk Lip-Sync</span>
                <input
                  type="checkbox"
                  checked={lipSync}
                  onChange={(e) => setLipSync(e.target.checked)}
                  className="accent-amber-500 h-4 w-4 rounded cursor-pointer"
                />
              </div>
            </>
          )}

          {/* TextToVideo Specific Controls */}
          {modeId === 'text-to-video' && (
            <>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">Motion Intensity</span>
                  <span className="text-amber-400 font-mono font-bold">{motionIntensity}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={motionIntensity}
                  onChange={(e) => setMotionIntensity(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold">Camera Trajectory</label>
                <select
                  value={cameraAngle}
                  onChange={(e) => setCameraAngle(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
                >
                  <option value="Dynamic Zoom">Dynamic Zoom</option>
                  <option value="Wave Undulation">Wave Undulation</option>
                  <option value="Rotational Roll">Rotational Roll</option>
                </select>
              </div>
            </>
          )}

          {/* Common Aspect Ratio & Voice Pickers */}
          <div className="space-y-1.5 pt-2 border-t border-border">
            <label className="text-xs text-muted-foreground font-semibold">Aspect Ratio</label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
            >
              <option value="9:16">9:16 Portrait (Reels / TikTok)</option>
              <option value="16:9">16:9 Landscape (YouTube)</option>
              <option value="1:1">1:1 Square (Instagram / LinkedIn)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-semibold">Voiceover Audio Voice</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-amber-500"
            >
              <option value="EXAVITQu4vr4xnSDxMaL">Bella (Soft &amp; Warm Female)</option>
              <option value="ErXwobaYiN019PkySvjV">Antoni (Engaging Male)</option>
              <option value="VR6AewLTigWG4xSOukaG">Arnold (Authoritative Crisp)</option>
              <option value="pNInz6obpgDQGcFmaJgB">Adam (Deep Documentary)</option>
            </select>
          </div>
        </div>

        {/* Trigger Render CTA */}
        <button
          onClick={handleSendPrompt}
          className="w-full py-3.5 mt-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-cyan-500 text-black font-extrabold text-xs shadow-xl shadow-amber-500/20 hover:opacity-90 transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Wand2 className="w-4 h-4 fill-black" />
          <span>Launch Video Job</span>
        </button>
      </div>
    </div>
  );
}
