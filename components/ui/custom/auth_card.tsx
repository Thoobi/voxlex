import { ReactNode } from 'react';
import { Link } from 'expo-router';
import { Checkbox } from 'expo-checkbox';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthstore } from '@/store/auth';
import CustomButton from '@/components/ui/custom/button';

interface AuthCardProps {
  children: ReactNode;
  page?: 'login' | 'register' | 'forgot' | 'verification';
}

export default function AuthCard({ children, page = 'login' }: AuthCardProps) {
  const { agreedToTerms, setAgreedToTerms } = useAuthstore();

  return (
    <View className={` flex w-full flex-col gap-5 rounded-lg border border-base-border px-5`}>
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 0.2, y: 3 }}
        end={{ x: 0.2, y: 0 }}
        style={{
          borderRadius: 8,
        }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      <View className="pt-10">{children}</View>
      <View className="flex-col items-center justify-center gap-5">
        {(page === 'register' || page === 'login') && (
          <View className="flex flex-row items-center gap-3">
            <View className="h-0.5 w-8 rounded bg-[#1E1E1E]" />
            <Text className="font-promptMedium text-base text-white/50">Or</Text>
            <View className="h-0.5 w-8 rounded bg-[#1E1E1E]" />
          </View>
        )}

        <View className="flex w-full flex-col gap-3 pb-10">
          {(page === 'register' || page === 'login') && (
            <CustomButton
              continuewith={'google'}
              value={page === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
              variant={'secondary'}
              onPress={() => {
                console.log('local');
              }}
            />
          )}
          {page === 'login' && (
            <View className="flex flex-row items-center justify-between">
              <Link href="/(auth)/register" className="font-promptLight text-sm text-white">
                Create Account
              </Link>
              <Link href="/(auth)/forgot_password" className="font-promptLight text-sm text-white">
                Forgot password
              </Link>
            </View>
          )}
          {page === 'register' && (
            <View className="flex w-full flex-col items-end gap-3 overflow-auto">
              <Link href="/(auth)" className="font-promptLight text-sm text-white">
                Already have an account?
              </Link>
              <View className="flex w-full flex-row items-center gap-3">
                <Checkbox
                  color={agreedToTerms ? '#000000' : '#ffffff'}
                  value={agreedToTerms}
                  onValueChange={(value) => {
                    setAgreedToTerms(value);
                  }}
                />
                <Text className="font-promptRegular flex-1 text-sm text-[#DEDEDE]/[0.62] ">
                  By Clicking &quot;Create Account&quot; you agree to our{' '}
                  <Link href={'/(auth)'} className="text-white underline">
                    Terms
                  </Link>{' '}
                  &{' '}
                  <Link href={'/(auth)'} className="text-white underline">
                    Conditions
                  </Link>
                  .
                </Text>
              </View>
            </View>
          )}
          {page === 'forgot' && (
            <View className="flex w-full flex-col items-end gap-3 overflow-auto">
              <Link href="/(auth)" className="font-promptLight text-sm text-white">
                Remember your account?
              </Link>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
