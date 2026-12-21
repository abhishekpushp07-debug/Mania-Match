import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import com.android.apksig.KeyConfig;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

public final class SignPlaytest {
    private static final String DEBUG_ALIAS = "androiddebugkey";
    private static final char[] DEBUG_PASSWORD = "android".toCharArray();
    private static final int FIRST_V2_API = 24;

    public static void main(String[] args) throws Exception {
        if (args.length != 3) {
            throw new IllegalArgumentException("Usage: SignPlaytest input.apk output.apk debug.keystore");
        }
        Path input = Path.of(args[0]);
        Path output = Path.of(args[1]).toAbsolutePath();
        Path keystorePath = Path.of(args[2]);
        if (Files.exists(output) && (Files.isSameFile(input, output) || Files.isSameFile(keystorePath, output))) {
            throw new IllegalArgumentException("Choose a separate path for the signed APK.");
        }

        KeyStore keystore = KeyStore.getInstance("PKCS12");
        try (var source = Files.newInputStream(keystorePath)) {
            keystore.load(source, DEBUG_PASSWORD);
        }
        if (!(keystore.getKey(DEBUG_ALIAS, DEBUG_PASSWORD) instanceof PrivateKey key)
                || !(keystore.getCertificate(DEBUG_ALIAS) instanceof X509Certificate certificate)) {
            throw new IllegalArgumentException("The debug keystore needs an androiddebugkey key and certificate.");
        }

        var signer = new ApkSigner.SignerConfig.Builder(DEBUG_ALIAS, new KeyConfig.Jca(key), List.of(certificate)).build();
        Path staged = Files.createTempFile(output.getParent(), "playtest-sign-", ".apk");
        try {
            new ApkSigner.Builder(List.of(signer))
                    .setInputApk(input.toFile())
                    .setOutputApk(staged.toFile())
                    .setOtherSignersSignaturesPreserved(false)
                    .setV1SigningEnabled(false)
                    .setV2SigningEnabled(true)
                    .setV3SigningEnabled(true)
                    .setV4SigningEnabled(false)
                    .build()
                    .sign();

            var verification = new ApkVerifier.Builder(staged.toFile())
                    .setMinCheckedPlatformVersion(FIRST_V2_API)
                    .build()
                    .verify();
            if (!verification.isVerified() || !verification.isVerifiedUsingV2Scheme()
                    || !verification.isVerifiedUsingV3Scheme()) {
                throw new IllegalStateException("APK v2/v3 verification failed: " + verification.getAllErrors());
            }
            if (!verification.getSignerCertificates().equals(List.of(certificate))) {
                throw new IllegalStateException("APK signer does not match the debug keystore.");
            }
            Files.move(staged, output, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(staged);
        }
    }
}
