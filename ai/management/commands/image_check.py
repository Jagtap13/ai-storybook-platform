from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from ai.image_client import ImageClientError, generate_image


class Command(BaseCommand):
    help = "Generate and save a Cloudflare Workers AI test image."

    def add_arguments(self, parser):
        parser.add_argument(
            "--output",
            default="generated_images/cloudflare-image-check.png",
            help="Path where the generated PNG should be saved.",
        )

    def handle(self, *args, **options):
        output_path = Path(options["output"]).expanduser()
        try:
            image_bytes = generate_image(
                "A friendly little fox reading a picture book under a glowing tree, "
                "warm children's storybook illustration, gentle colors"
            )
        except ImageClientError as error:
            raise CommandError(str(error)) from None

        try:
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_bytes(image_bytes)
        except OSError:
            raise CommandError("Could not save the generated image to that path.") from None

        self.stdout.write(self.style.SUCCESS(f"Test image saved to {output_path.resolve()}"))
