<?php

declare(strict_types=1);

namespace OCA\TafSkin\AppInfo;

use OCA\TafSkin\Listener\InjectSkin;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;

class Application extends App implements IBootstrap {
	public const APP_ID = 'tafskin';

	public function __construct() {
		parent::__construct(self::APP_ID);
	}

	public function register(IRegistrationContext $context): void {
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, InjectSkin::class);
		$context->registerEventListener(BeforeLoginTemplateRenderedEvent::class, InjectSkin::class);
	}

	public function boot(IBootContext $context): void {
	}
}
