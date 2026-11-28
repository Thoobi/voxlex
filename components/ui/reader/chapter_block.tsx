import { View, Text, ScrollView, Image, Platform, type TextStyle } from 'react-native';
import type { DisplayBlock } from '@/lib/clean_blocks';
import { HIGHLIGHT_BG, segmentText, type TextRange } from '@/lib/highlights';
import type { TextMark } from '@/service/book/books';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
const ICON_SIZE = 28;

/**
 * Paragraph text with its marks applied: citations ("[2]", "[Krakowiak, 2009]") small and dim,
 * the reader's highlights as a soft colour behind the text.
 */
function MarkedText({
  text,
  marks,
  highlights,
  className,
  style,
}: {
  text: string;
  marks?: TextMark[];
  highlights?: TextRange[];
  className: string;
  style?: TextStyle;
}) {
  return (
    <Text className={className} style={style}>
      {segmentText(text, marks, highlights).map((part, i) => {
        const bg = part.color ? { backgroundColor: HIGHLIGHT_BG[part.color] } : undefined;
        if (part.citation) {
          return (
            <Text key={i} className="font-promptLight text-xs text-white/40" style={bg}>
              {part.text}
            </Text>
          );
        }
        return bg ? (
          <Text key={i} style={bg}>
            {part.text}
          </Text>
        ) : (
          part.text
        );
      })}
    </Text>
  );
}

/** Heading size by level: 1 = chapter title … 4+ = minor section. Scales with the text size. */
function headingStyle(level: number | undefined, base: TextStyle): TextStyle {
  const factor = { 1: 1.6, 2: 1.35, 3: 1.2 }[level ?? 2] ?? 1.08;
  return {
    fontSize: (base.fontSize ?? 16) * factor,
    lineHeight: (base.lineHeight ?? 28) * Math.max(1.05, factor * 0.9),
  };
}

export function ChapterBlock({
  block,
  textStyle,
  highlights,
}: {
  block: DisplayBlock;
  textStyle: TextStyle;
  /** The reader's highlights in this block (text blocks only) */
  highlights?: TextRange[];
}) {
  switch (block.type) {
    case 'heading':
      return (
        <Text
          style={headingStyle(block.level, textStyle)}
          className={`font-promptMedium text-white ${block.level === 1 ? 'mt-2' : 'mt-1'}`}>
          {block.text}
        </Text>
      );

    case 'text':
      return (
        <MarkedText
          text={block.text ?? ''}
          marks={block.marks}
          highlights={highlights}
          style={textStyle}
          className="font-promptLight text-white/85"
        />
      );

    case 'list':
      return (
        <View className="flex flex-col gap-2.5 pl-1">
          {block.items.map((item, i) => (
            <View key={i} className="flex flex-row gap-3">
              <Text
                style={textStyle}
                className={`font-promptRegular text-white/60 ${
                  block.ordered ? 'min-w-[22px] text-right' : ''
                }`}>
                {block.ordered ? `${(block.start ?? 1) + i}.` : '•'}
              </Text>
              <MarkedText
                text={item.text}
                marks={item.marks}
                style={textStyle}
                className="flex-1 font-promptLight text-white/85"
              />
            </View>
          ))}
        </View>
      );

    case 'code':
      // Monospace, no wrapping: long lines scroll sideways so indentation stays intact
      return (
        <View className="overflow-hidden rounded-lg border border-base-border bg-white/[0.04]">
          {!!block.language && (
            <Text className="border-b border-b-base-border px-3 py-1.5 font-promptLight text-[10px] uppercase tracking-wider text-white/40">
              {block.language}
            </Text>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text
              style={{
                fontFamily: MONO,
                fontSize: Math.max(12, (textStyle.fontSize ?? 16) - 3),
                lineHeight: Math.max(18, (textStyle.lineHeight ?? 28) - 8),
              }}
              className="p-3 text-white/85">
              {block.text}
            </Text>
          </ScrollView>
        </View>
      );

    case 'footnote':
      return (
        <View className="flex flex-row gap-2 border-l-2 border-l-white/15 pl-3">
          {!!block.marker && (
            <Text className="font-promptRegular text-xs leading-5 text-white/50">
              {block.marker}
            </Text>
          )}
          <Text className="flex-1 font-promptLight text-xs leading-5 text-white/55">
            {block.text}
          </Text>
        </View>
      );

    case 'image': {
      if (!block.image_url) return null;
      // Icons (tip/note markers) stay small, never full-width figures
      if (block.role === 'icon') {
        return (
          <Image
            source={{ uri: block.image_url }}
            style={{
              width: ICON_SIZE,
              height:
                block.width && block.height ? (ICON_SIZE * block.height) / block.width : ICON_SIZE,
            }}
            resizeMode="contain"
          />
        );
      }
      return (
        <Figure
          url={block.image_url}
          width={block.width}
          height={block.height}
          caption={block.caption}
        />
      );
    }

    case 'math':
      // EPUB equations usually have no image; read the spoken stand-in instead
      if (!block.image_url) {
        return block.spoken ? (
          <Text style={textStyle} className="text-center font-prompt-light-italic text-white/70">
            {block.spoken}
          </Text>
        ) : null;
      }
      return <Figure url={block.image_url} width={block.width} height={block.height} />;

    default: {
      // A block type newer than this app: show its text if it has any
      const text = (block as { text?: unknown }).text;
      return typeof text === 'string' && text ? (
        <Text style={textStyle} className="font-promptLight text-white/85">
          {text}
        </Text>
      ) : null;
    }
  }
}

function Figure({
  url,
  width,
  height,
  caption,
}: {
  url: string;
  width?: number;
  height?: number;
  caption?: string;
}) {
  const aspectRatio = width && height ? width / height : 16 / 9;
  return (
    <View className="flex flex-col gap-2">
      <Image
        source={{ uri: url }}
        style={{ width: '100%', aspectRatio, backgroundColor: '#FFFFFF0D' }}
        resizeMode="contain"
        className="rounded-md"
      />
      {!!caption && (
        <Text className="text-center font-promptLight text-xs text-white/50">{caption}</Text>
      )}
    </View>
  );
}
